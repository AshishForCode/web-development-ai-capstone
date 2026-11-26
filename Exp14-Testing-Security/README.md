# Exp 14: Testing, Debugging, Performance and Security

## Scope and setup

The workspace currently has no Next.js application. The checks below target the runnable Express/MongoDB services in Exp 5/15 (tasks), Exp 6 (authentication/admin), and Exp 8 (students/unique email and roll number). Browser smoke tests cover the active UI routes for Exp 5, Exp 10, Exp 11, and Exp 12. Set `SMOKE_URLS` to the complete comma-separated route list for the checkout being tested.

Node.js 18.18 or newer is required. Install the isolated test tools and browser:

```powershell
cd Exp14-Testing-Security
npm install
npx playwright install chromium
```

Playwright uses its installed Chromium by default. To use a system-installed browser instead, set `PW_CHANNEL=chrome` (or `msedge`) before running the smoke tests.

### Tests

```powershell
npm run test:unit
npm run test:api
npm run test:smoke
```

`test:api` uses Node's built-in `fetch` against running services. It checks task CRUD, validation details, escaped search, sort allowlists, pagination caps, malformed/missing IDs, auth status codes, student uniqueness conflicts, and health endpoints.

The validation unit tests call the authentication credential validator directly and cover valid values, invalid fields, and the 60-character name / 8-character minimum / 72-byte password boundaries. The API's validation behavior is also checked over HTTP.

Task Manager defaults to `http://127.0.0.1:3000`; set `AUTH_API_URL` and `STUDENT_API_URL` to include Exp 6 and Exp 8 in the same run. Start those apps with distinct ports and a test database, then run `npm run test:api`. For example:

```powershell
$env:AUTH_API_URL = "http://127.0.0.1:3006"
$env:STUDENT_API_URL = "http://127.0.0.1:3008"
npm run test:api
```

Tests for auth/student are reported as skipped unless their URLs are configured. The Playwright smoke test visits each URL in `SMOKE_URLS` (default: `http://127.0.0.1:3000/`, `:3001/`, `:3011/`, and `:3012/` — Exp 5, 10, 11, and 12), requires exactly one visible `h1`, and fails for page exceptions or console errors. Start the selected apps before the smoke command; use the application-specific setup instructions in each experiment.

Point API tests only at disposable test databases: they create records, delete task/student fixtures, and auth registration leaves its generated test user behind.

### Debugging record

No failing tests are considered resolved by weakening assertions. For every failure found during a run, record:

| Failing test | Root cause | Minimal fix | Regression test |
| --- | --- | --- | --- |
| Playwright smoke: missing Chromium executable | The initial Playwright setup had no managed browser installed. | Use the local Chrome channel during this run; document `npx playwright install chromium` for clean environments. | `test:smoke` launches a browser and checks every configured route. |
| Initial API test setup could not start its temporary MongoDB | `mongodb-memory-server` needed to download a 600 MB database binary that was not cached in this environment. | Make the API suite use `fetch` against configured running services instead of bootstrapping its own database. | The API tests exercise the live task service; auth/student checks are ready when their base URLs are configured. |
| Playwright smoke: Exp 5 console error | The page had no favicon link, so Chromium requested `/favicon.ico` and received 404. | Add a linked SVG favicon (also applied to the matching Exp 15 task-manager UI and Exp 11). | `test:smoke` fails on console errors and verifies configured pages load cleanly. |
| Playwright smoke: Exp 10 heading and Exp 12 console failures | Exp 10 had no `<h1>`; Exp 12 lacked a favicon link and returned 404 for `/favicon.ico`. | Promote the existing visible Medha AI brand to the page `<h1>` without changing its visual style; add a linked SVG favicon to Exp 12. | The one-visible-`h1` and no-console-error checks cover both regressions. |

If a later run fails, replace this row with the observed failure, its verified cause, the smallest code fix, and the test that now prevents recurrence.

## Performance

Lighthouse command (run against three representative live pages; Chromium must be installed):

```powershell
npm run lighthouse -- http://localhost:3000/ --chrome-path="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --only-categories=performance --output=json --output-path=./lighthouse-task-manager.json --quiet
npm run lighthouse -- http://localhost:3011/ --chrome-path="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --only-categories=performance --output=json --output-path=./lighthouse-content-studio.json --quiet
npm run lighthouse -- http://localhost:3012/ --chrome-path="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --only-categories=performance --output=json --output-path=./lighthouse-image-studio.json --quiet
```

Record median scores from three runs under the same device profile before and after each optimization; avoid comparing a single noisy run.

| Optimization | Expected impact / measure |
| --- | --- |
| Use `.lean()` for read-only Mongoose list/detail queries | Less document hydration and allocation; compare API p95 latency and heap use under a representative dataset. |
| Add indexes matching measured filter/sort combinations (for example `done + createdAt`, or student `course + gpa`) | Lower scanned-document count and query latency; validate with `explain("executionStats")`. Avoid speculative indexes that slow writes. |
| Keep pagination capped and use cursor pagination for deep result sets | Bounded response sizes and more stable latency; check max response bytes and p95 on deep pages. |
| Debounce search input and cancel stale requests | Fewer redundant API calls while typing; count requests per search interaction and confirm the latest response wins. |
| Lazy-load below-the-fold images and serve responsive modern formats | Lower initial transfer and image decode work; measure LCP and transferred bytes. |
| Reserve image/card dimensions with `width`/`height` or `aspect-ratio` | Reduce CLS; target CLS < 0.1. |
| Cache immutable static assets with long-lived cache headers | Fewer repeat-visit bytes and faster subsequent loads; compare repeat navigation transfer and TTFB. |

### Lighthouse baseline (single local run)

Measured with Lighthouse's mobile emulation on 2026-11-25. These are one-run baselines, not medians:

| Route | Performance | FCP | LCP | TBT | CLS |
| --- | ---: | ---: | ---: | ---: | ---: |
| Exp 5 Task Manager (`:3000/`) | 100 | 1.1 s | 1.1 s | 10 ms | 0.004 |
| Exp 11 Content Studio (`:3011/`) | 100 | 1.5 s | 1.5 s | 0 ms | 0.019 |
| Exp 12 Image Studio (`:3012/`) | 100 | 1.5 s | 1.5 s | 0 ms | 0.019 |

Repeat each audit three times under the same browser/device profile before claiming an optimization improved the baseline.

## Security review

Review basis: source in Exp 6, Exp 8, and Exp 15; no Next.js source is present to inspect. This is a local educational app review, not a penetration test.

### OWASP Top 10 (2021) checklist

| Category | Result |
| --- | --- |
| A01 Broken Access Control | **Finding:** task CRUD in Exp 5/15 has no authentication or ownership checks. Exp 6 admin routes do require a verified token and admin role. |
| A02 Cryptographic Failures | **Pass with follow-up:** Exp 6 stores bcrypt hashes (cost 12) and does not return the hash. Use HTTPS and secure secret storage in deployment. |
| A03 Injection | **Pass for checked paths:** task/student search escapes regex metacharacters; sort keys are allowlisted; write bodies reject unsupported fields. Retain tests for literal search and sort allowlists. |
| A04 Insecure Design | **Finding:** public unrestricted task mutation is unsafe if the demo is exposed beyond localhost. Add authentication and per-record authorization before deployment. |
| A05 Security Misconfiguration | **Finding:** task and auth services use permissive `cors()` defaults. Restrict allowed origins for deployment; 20 KB JSON limits are already set. |
| A06 Vulnerable and Outdated Components | **Follow-up:** `npm audit` on the initial Exp 14 toolchain reported 10 high and 20 moderate transitive advisories. After updating Lighthouse, the full Exp 14 toolchain audit reports zero; application dependencies in other experiments still need their own scans. |
| A07 Identification and Authentication Failures | **Finding:** Exp 6 falls back to a known demo admin password when its environment variable is unset. JWT also lacks issuer/audience constraints. Require admin credentials from secret storage, disable demo seeding in production, and add issuer/audience constraints and login throttling. |
| A08 Software and Data Integrity Failures | **Not fully assessed:** no CI/deployment provenance review was in scope. Pin and review dependencies and protect release workflows. |
| A09 Security Logging and Monitoring Failures | **Finding:** no auth rate-limit or security-event monitoring is present. Add structured audit events and alert on repeated login failures without logging tokens/passwords. |
| A10 Server-Side Request Forgery | **No issue identified in checked task/auth/student routes:** no user-controlled server-side URL fetch path was found. Review AI/provider integrations separately. |

### Ranked findings and paste-ready before/after record

| Severity | Finding / observed before | Minimal fix / target after |
| --- | --- | --- |
| **High** | Exp 5/15 task endpoints allow any caller to list, create, update, and delete every task. | Require authentication and authorize each operation against the task owner; add 401/403/IDOR regression tests. |
| **High** | Exp 6 seeds an administrator with a known fallback password when `DEMO_ADMIN_PASSWORD` is unset. | Require a strong deployment secret, disable demo seeding outside development, and add startup/config regression tests. |
| **Medium** | Exp 5, Exp 6, and Exp 15 use default permissive CORS configuration. | Set an explicit production origin allowlist and test rejected origins. |
| **Medium** | Exp 5/8/15 not-found responses include request details; some validation paths return database-generated cast messages. | Return stable generic client messages and keep diagnostic detail in server logs; assert response bodies do not expose internals. |
| **Medium** | Login endpoints have no rate limiting or security-event monitoring. | Add per-account/IP throttling, generic login responses, and token-free audit events; test throttling behavior. |
| **Low** | JWT validation does not constrain issuer/audience; secret strength is checked by length only. | Configure and verify issuer/audience, use a managed high-entropy secret, and rotate it; test invalid claims and weak/missing secrets. |
| **Low** | Mongoose list reads in Exp 15 hydrate full documents; no task-specific query indexes are declared. | Apply `.lean()` to read-only queries and add only indexes justified by query plans; benchmark p95 and write overhead. |

Verified good controls: `.env` is ignored in Exp 6/15; checked-in examples are clearly demo placeholders (do not deploy their defaults); Express JSON bodies are capped at 20 KB (the image endpoint has a 10 MB limit); Exp 6 hashes passwords with bcrypt cost 12 and omits hashes from user responses; public registration does not accept a role; admin endpoints verify JWT and role; student email/roll number have unique indexes; query sorting is allowlisted and search strings are regex-escaped. The task API's 100-item pagination cap and the content studio's 250 ms search debounce are already implemented; preserve them and add stale-request cancellation where relevant.
