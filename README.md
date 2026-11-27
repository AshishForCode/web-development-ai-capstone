# Web Development AI Capstone

A collection of 15 web-development experiments, progressing from HTML, CSS, JavaScript, and DOM fundamentals to backend APIs, AI-powered applications, deployment, testing, and a full-stack capstone.

## Experiments

| Experiment | Focus |
| --- | --- |
| [Exp 01](./Exp01-Portfolio/) | Personal portfolio |
| [Exp 02](./Exp02-Landing-Page/) | Landing page |
| [Exp 03](./Exp03-DOM-Lab/) | JavaScript DOM practice |
| [Exp 04](./Exp04-Multi-Page-Website/) | Multi-page website |
| [Exp 05](./Exp05-CRUD-App/) | CRUD task manager with Express and MongoDB |
| [Exp 06](./Exp06-Authentication/) | Authentication and authorization |
| [Exp 07](./Exp07-REST-API/) | Product catalogue REST API |
| [Exp 08](./Exp08-Student-Management/) | Student management |
| [Exp 09](./Exp09-AI-Text-Generation/) | AI text generation |
| [Exp 10](./Exp10-AI-Chatbot/) | AI campus helpdesk chatbot |
| [Exp 11](./Exp11-Content-Generator/) | AI content generator |
| [Exp 12](./Exp12-AI-Image-Studio/) | AI image studio |
| [Exp 13](./Exp13-Deployment/) | Deployment and release practices |
| [Exp 14](./Exp14-Testing-Security/) | Testing, performance, and security |
| [Exp 15](./Exp15-Full-Stack-App/) | Aster Studio full-stack capstone |

## Aster Studio

The capstone combines a Next.js frontend with an Express API and MongoDB. It includes a public marketing site, authenticated content and image-generation studios, a campus helpdesk, and administrator-only student management. AI features support configured providers and local demo modes.

See the [capstone guide](./Exp15-Full-Stack-App/README.md) for architecture, routes, environment variables, deployment, and security notes.

### Run locally

Requirements: Node.js 18.18 or newer and npm.

```sh
npm install
```

Configure the API using `Exp15-Full-Stack-App/.env.example` as described in the [capstone guide](./Exp15-Full-Stack-App/README.md), then start the API and frontend from the repository root in separate terminals:

```sh
npm run dev:api
npm run dev:web
```

The frontend is available at `http://localhost:3000`; the API health endpoint is `http://localhost:4000/api/health`.

### Open the project gallery

Start the frontend and the project demos in separate terminals:

```sh
npm run dev:web
npm run demos:start
```

Open `/projects` on the frontend to browse all 15 experiments. The launcher serves Experiments 1–12 on ports `4101`–`4112`, starts the Exp 15 API on port `4000`, and uses local demo providers for AI features. It runs one temporary MongoDB instance for the database-backed demos; their data is discarded when the launcher stops. Experiments 13–14 link to their deployment and testing guides.

### Verify

```sh
npm run test:api
npm run build:web
npm run typecheck --workspace=aster-studio-web
```

Each experiment is organized in its own directory and may have separate setup instructions and dependencies.
