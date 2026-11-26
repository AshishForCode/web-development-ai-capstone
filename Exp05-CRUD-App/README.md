# Task Manager

A responsive task manager with an Express REST API, Mongoose, and MongoDB. When `MONGODB_URI` is unset, the server starts an ephemeral `mongodb-memory-server` database for local development.

## Run locally

1. Install Node.js (18.18 or newer).
2. From this folder, install dependencies:

   ```sh
   npm install
   ```

3. Optionally copy `.env.example` to `.env` and set `MONGODB_URI` to a MongoDB connection string. Without it, the app uses an in-memory database; tasks are lost when the server stops.
4. Start the server:

   ```sh
   npm run dev
   ```

5. Open `http://localhost:3000`.

`PORT` defaults to `3000`. The health endpoint is `GET /api/health`.

## Task fields

- `title`: required string, trimmed, maximum 120 characters
- `description`: string, defaults to `""`, maximum 1000 characters
- `priority`: `low`, `medium`, or `high`; defaults to `medium`
- `done`: boolean; defaults to `false`
- `createdAt` and `updatedAt`: managed timestamps

## REST API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/tasks?search=&done=&sort=&page=&limit=` | List matching tasks (default sort: newest first; page size: 20, maximum: 100) |
| `GET` | `/api/tasks/:id` | Read one task |
| `POST` | `/api/tasks` | Create a task (`201`, with a `Location` header) |
| `PUT` | `/api/tasks/:id` | Replace all editable fields; omitted fields use their defaults |
| `PATCH` | `/api/tasks/:id` | Update supplied fields |
| `DELETE` | `/api/tasks/:id` | Delete a task (`204`) |

Search is a case-insensitive literal match against title and description. Sort keys are `title`, `priority`, `done`, `createdAt`, and `updatedAt`; prefix a key with `-` for descending order. List responses contain `tasks` and pagination metadata. Validation errors and invalid IDs return `400`, duplicate keys return `409`, and missing tasks return `404`.
