# Exp 15 — Aster Studio

Aster Studio is the deployable full-stack capstone: a public marketing site and a protected creative workspace for content, helpdesk chat, and image generation, with admin-only student management.

## Exp 15 task-sheet match

| Requirement | Aster Studio implementation | Status |
| --- | --- | --- |
| Responsive frontend | Next.js and TypeScript public site, registration/login, dashboard, content studio, helpdesk, image tools, and admin student UI | Implemented |
| Backend | Express REST API with authentication, student, content, chat, image, and health endpoints | Implemented |
| Database | MongoDB/Mongoose user and student models; local development can use ephemeral MongoDB, production is configured for Atlas | Implemented; Atlas production connection not configured yet |
| Authentication | Public registration/login, bcrypt password hashes, JWT sessions, and admin role checks | Implemented |
| Generative AI API | OpenAI-backed text generation and chat; image generation via Pollinations/OpenAI and optional Gemini image captioning | Implemented; provider keys must be configured for live AI services |
| Cloud deployment | Vercel frontend, Render API Blueprint, and MongoDB Atlas deployment steps are documented | **Pending:** no production URLs or live deployment verification yet |

## Architecture

```text
Browser
  └─ Next.js App Router + TypeScript + Tailwind (Vercel)
       └─ shared API client: NEXT_PUBLIC_API_BASE + JWT bearer token
            └─ Express REST gateway (Render)
                 ├─ existing Exp 6 authentication and role guards
                 ├─ existing Exp 8 student CRUD and MongoDB aggregates
                 ├─ existing Exp 9 shared OpenAI/Gemini/demo text provider
                 ├─ existing Exp 10 FAQ/chat behavior
                 ├─ existing Exp 11 content validation and format templates
                 └─ existing Exp 12 Pollinations/OpenAI image generation
                      └─ Mongoose → MongoDB Atlas
```

The API composes the existing experiment modules from their sibling folders; those folders must remain in the repository checkout when deploying the API. The root npm workspace installs their shared runtime dependencies in the repository-level `node_modules`. Exp 15 is a single Aster Studio application; it does not include the earlier standalone task-manager scaffold.

Passwords use bcrypt hashes, access tokens expire after one hour, and role checks use the user's current database role. Registration never accepts a role. Public pages are open, the workspace requires a valid token, and student management requires an administrator token on both the client and the API. Browser code has one API client module; it adds bearer tokens, normalizes errors, and clears the local session on HTTP 401.

## Run locally

Requirements: Node.js 18.18 or newer and npm.

1. From the repository root, install the workspace packages:

   ```sh
   npm install
   ```

2. Copy `Exp15-Full-Stack-App/.env.example` to `Exp15-Full-Stack-App/.env`. Replace `JWT_SECRET` with a random value of at least 32 characters. The local example enables demo-user seeding and demo AI; do not copy these settings into production.
3. Optionally set `NEXT_PUBLIC_API_BASE` in `Exp15-Full-Stack-App/web/.env.local`; the default is `http://localhost:4000/api`.
4. Start the API and frontend in separate terminals from the repository root:

   ```sh
   npm run dev:api
   npm run dev:web
   ```

5. Open `http://localhost:3000`. Create an account on `/register`, then use the API health check at `http://localhost:4000/api/health`.

The local API starts an ephemeral MongoDB when `MONGODB_URI` is unset. Its data is lost when the process stops. With `SEED_DEMO_USERS=true`, the development API seeds:

| Role | Email | Password |
| --- | --- | --- |
| User | `demo.user@example.com` | `UserPass123!` |
| Admin | `demo.admin@example.com` | `AdminPass123!` |

Change these values in `.env` before sharing a local demo. Demo seeding is rejected when `NODE_ENV=production`.

## Route map

### Browser pages

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Marketing home |
| `/projects` | Public | Gallery of all 15 experiments and their local demos or guides |
| `/about` | Public | About Aster Studio |
| `/services` | Public | Product studios |
| `/contact` | Public | Contact form using Exp 4 validation; demo-only, no message is transmitted |
| `/register` | Public | Validated account creation; new accounts receive the regular-user role |
| `/login` | Public | Sign in |
| `/dashboard` | Authenticated | Workspace overview |
| `/studio` | Authenticated | Content studio |
| `/helpdesk` | Authenticated | Conversational helpdesk |
| `/images` | Authenticated | Image generation studio |
| `/admin/students` | Admin | Student directory, CRUD, and aggregates |

### REST API

All API routes are under `/api`. Private endpoints require `Authorization: Bearer <JWT>`.

| Method | Endpoint | Access | Reused capability |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Service/database readiness |
| `POST` | `/auth/register` | Public | Exp 6; public sign-up always creates a regular user |
| `POST` | `/auth/login` | Public | Exp 6; bcrypt verification and one-hour JWT |
| `GET` | `/auth/me` | Authenticated | Exp 6; current safe profile |
| `GET` | `/users` | Admin | Exp 6; safe user directory |
| `DELETE` | `/users/:id` | Admin | Exp 6; protected user deletion |
| `GET` | `/students` | Admin | Exp 8; search, filtering, pagination, sorting |
| `GET` | `/students/stats` | Admin | Exp 8; MongoDB course aggregates |
| `GET` | `/students/:id` | Admin | Exp 8; student detail |
| `POST` | `/students` | Admin | Exp 8; validated student creation |
| `PUT`, `PATCH` | `/students/:id` | Admin | Exp 8; validated student update |
| `DELETE` | `/students/:id` | Admin | Exp 8; student deletion |
| `GET` | `/ai/config` | Authenticated | Exp 9; active text provider/model/demo status |
| `POST` | `/content/generate` | Authenticated | Exp 11 format validation/templates + Exp 9 provider |
| `GET` | `/chat/config` | Authenticated | Exp 10 helpdesk branding + Exp 9 provider status |
| `POST` | `/chat` | Authenticated | Exp 10 FAQ/session behavior + Exp 9 provider |
| `DELETE` | `/chat/:sessionId` | Authenticated | Exp 10; clear in-memory conversation |
| `GET` | `/image/config` | Authenticated | Exp 12; default provider/caption availability |
| `POST` | `/image/generate` | Authenticated | Exp 12; Pollinations, OpenAI, or local demo |
| `POST` | `/image/enhance` | Authenticated | Exp 12; prompt enhancement |
| `POST` | `/image/caption` | Authenticated | Exp 12; Gemini vision when configured |

## Environment variables

Set secrets in the platform's encrypted environment settings. Do not expose server keys through `NEXT_PUBLIC_*`.

| Variable | Platform | Required / purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE` | Vercel | Public API base ending in `/api`; use the Render URL |
| `MONGODB_URI` | Render | Required Atlas connection string; never put in Vercel |
| `JWT_SECRET` | Render | Required random signing secret, at least 32 characters |
| `CORS_ORIGINS` | Render | Comma-separated exact Vercel production/approved preview origins |
| `PORT` | Render | Injected by Render; local API defaults to `4000` |
| `NODE_ENV` | Render | Set to `production` |
| `AI_PROVIDER` | Render | `openai`, `gemini`, or `demo`; defaults from configured keys when omitted |
| `OPENAI_API_KEY` | Render | Optional server-side text and image provider key |
| `GEMINI_API_KEY` | Render | Optional server-side text provider and image-caption key |
| `OPENAI_MODEL` | Render | Optional text model override; defaults to `gpt-4o-mini` |
| `GEMINI_MODEL` | Render | Optional Gemini model override; defaults to `gemini-2.0-flash` |
| `ASSISTANT_NAME` | Render | Optional helpdesk name; defaults to `Aster Guide` |
| `COLLEGE_NAME` | Render | Optional helpdesk organization label |
| `CONTACT_EMAIL` | Render | Optional helpdesk fallback email |
| `SEED_DEMO_USERS` | Local only | Set `true` to seed the two coursework demo accounts; forbidden in production |
| `DEMO_USER_EMAIL`, `DEMO_USER_PASSWORD` | Local only | Optional user demo account values |
| `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD` | Local only | Optional admin demo account values |

Pollinations requires no API key. Provider keys are read only by the Express service; provider responses return the provider/model/demo status, not credentials.

## Deployment checklist

Deploy the Vercel frontend first to get its production origin. It can build with its local API default temporarily. Then create the Render API with that exact origin in `CORS_ORIGINS`, and finally set `NEXT_PUBLIC_API_BASE` in Vercel to the Render API URL and redeploy the frontend.

### MongoDB Atlas

- [ ] Create a production cluster and a least-privilege application database user.
- [ ] Add Render's supported outbound IP ranges to Atlas Network Access; avoid using `0.0.0.0/0` as a default.
- [ ] Store the database URI only as Render's `MONGODB_URI`; URL-encode special characters in credentials.
- [ ] Configure backups/point-in-time recovery appropriate to the selected Atlas tier.

### Express API on Render

- [ ] Create a Render Blueprint from the repository root using [`render.yaml`](../render.yaml). It configures the API service, health check, generated JWT secret, and prompts for `MONGODB_URI`, `CORS_ORIGINS`, and `OPENAI_API_KEY`.
- [ ] Confirm the service **Root Directory** is the repository root, not `Exp15-Full-Stack-App`, because the gateway imports sibling experiment modules.
- [ ] Use the Node runtime and `npm install --omit=dev` as the build/install command. The API's `mongodb-memory-server` is development-only, so production does not download or bundle a local database.
- [ ] Set the start command to `npm run start --workspace=aster-studio-api`.
- [ ] Set `MONGODB_URI`, a strong `JWT_SECRET`, `NODE_ENV=production`, `CORS_ORIGINS`, and optional AI/branding variables. Production startup rejects missing/wildcard CORS configuration.
- [ ] Confirm `SEED_DEMO_USERS` is unset or `false`. Production startup rejects demo seeding and missing MongoDB configuration.
- [ ] Set health check path to `/api/health`; wait for a healthy status.

### Next.js frontend on Vercel

- [ ] Import the repository and set the project **Root Directory** to `Exp15-Full-Stack-App/web`.
- [ ] Select the Next.js framework preset and use `npm run build` (with npm workspaces enabled by the repository root package).
- [ ] Set `NEXT_PUBLIC_API_BASE=https://<render-service>.onrender.com/api` for Production and the intended Preview API for Preview.
- [ ] Add exact deployed origins to Render's `CORS_ORIGINS`, redeploy the API, then redeploy the frontend.
- [ ] Verify login, a generated content response, helpdesk chat, image generation, and admin-only student access on the deployed site.
- [ ] Confirm browser bundles and requests contain no MongoDB URI, JWT secret, or AI provider key.

### Provision the first administrator

Production demo-user seeding is disabled, and public registration always creates a regular user. After deploying, register the account that should manage students. Temporarily allow your current IP in Atlas Network Access, then from the repository root set the production `MONGODB_URI` and registered account's `ADMIN_EMAIL` in the ignored `Exp15-Full-Stack-App/.env` file and run:

```sh
npm run provision-admin --workspace=aster-studio-api
```

The one-time command promotes only that already-registered account. Do not add these production values to the repository or Render configuration; remove them from the local `.env` and remove your temporary Atlas IP rule when finished.

## Rollback procedure

1. Pause releases and identify the last known-good Vercel and Render deployments and their commits.
2. Roll back Vercel and Render to those deployments; verify the restored frontend still targets a compatible API version.
3. For configuration-only failures, restore the previous encrypted platform values and redeploy/restart the affected service without exposing secret values in logs.
4. If a data migration or destructive write is involved, do not assume application rollback reverses it. Restore from the Atlas backup/PITR plan and coordinate recovery before allowing further writes.
5. Smoke-test `/api/health`, login, one read and safe write, role denial for a regular user, and the affected AI route. Monitor logs and database health.
6. Fix forward on a branch, run checks, preview on Vercel, and deploy only after the API and UI pass the same smoke tests.

## Viva end-to-end demo

1. Open `/` and introduce the Aster Studio public marketing site.
2. Visit About, Services, and Contact; submit an invalid contact form and show that the shared Exp 4 validation reports field errors. Submit valid demo values to show the success message (the form intentionally does not transmit data).
3. Open Login and sign in with the local demo account (see the local credentials table above).
4. In the workspace overview, point out the Content Studio, Helpdesk Chat, and Image Studio cards.
5. Open Content Studio, choose a format and tone, enter a topic, generate a draft, and show the active provider and demo/live badge.
6. Open Helpdesk Chat, ask a question (for example, “How do I get started?”), then ask a follow-up. Explain that chat history is held in the API process memory.
7. Open Image Studio, generate a square Pollinations image without a key, then select local demo to demonstrate deterministic fallback. Show the provider label and download action.
8. Log out, then sign in with the local admin demo account.
9. Open **Students**; demonstrate course aggregates, search, add/edit/delete, and the admin-only navigation link.
10. Log out. Optionally try `/admin/students` in a signed-out window and sign in as a regular user to show that both client and API access are protected.

## Capstone-to-experiment reuse

| Capstone layer | Reused experiment | Reused work |
| --- | --- | --- |
| Public multi-page structure and validated contact form | Exp 4 | Page hierarchy and the existing `validateContact` browser validation module |
| Auth, safe user model, bcrypt, JWT, role guards | Exp 6 | Existing auth routes, user schema, middleware, and safe JSON serialization |
| REST conventions and normalized API behavior | Exp 7 | API-first route patterns, explicit validation/errors, health check conventions |
| Admin student management | Exp 8 | Student model, validated CRUD/search/pagination, and MongoDB aggregation |
| Shared AI provider | Exp 9 | OpenAI/Gemini/demo provider selection and provider metadata; used by content and chat |
| Helpdesk behavior | Exp 10 | FAQ topic matching, contextual follow-ups, and conversation behavior; provider calls use Exp 9 |
| Content studio | Exp 11 | Validated format/tone/length inputs, format-specific prompt guides, and demo templates |
| Image studio | Exp 12 | Pollinations, OpenAI, local SVG demo, prompt enhancement, and optional Gemini captioning |
| Hosting and release process | Exp 13 | Vercel, Render, Atlas, CORS, environment ownership, rollback and smoke-check practices |
| Quality/security checks | Exp 14 | API tests, role checks, exact-origin CORS, no public student writes, and safe production configuration |

## Project implementation brief

The capstone brief is to build one complete AI-enabled full-stack application with a responsive frontend, backend, database, authentication, generative AI, and cloud deployment. Aster Studio brings these layers together with a Next.js and TypeScript frontend, Express REST API, MongoDB persistence, bcrypt/JWT authentication, content and chat generation, image tools, and administrator-only student management. AI provider keys stay on the server; local demo mode supports development without credentials.

## Verification

From the repository root:

```sh
npm run test:api
npm run build:web
npm run typecheck --workspace=aster-studio-web
```

The API tests cover unauthenticated access denial for private reads and writes, unavailable-database health status, rejection of unconfigured CORS origins, and production configuration requirements.
