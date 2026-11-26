# Authentication and Authorization

A responsive account-access demo built with Express, Mongoose, MongoDB, bcrypt, and JWT. The browser interface supports registration, login, a signed-in profile, and an admin-only user directory.

## Run locally

1. Use Node.js 18.18 or newer.
2. From this folder, install dependencies:

   ```sh
   npm install
   ```

3. Copy `.env.example` to `.env`. Set `JWT_SECRET` to a random secret at least 32 characters long. Optionally set `MONGODB_URI`; when omitted, the app uses an ephemeral in-memory MongoDB instance for local demos.
4. Start the server:

   ```sh
   npm run dev
   ```

5. Open `http://localhost:3000`.

The app seeds two accounts on startup when their email addresses do not already exist. Defaults are `demo.user@example.com` / `UserPass123!` and `demo.admin@example.com` / `AdminPass123!`. Override their email and password with the `DEMO_USER_*` and `DEMO_ADMIN_*` environment variables. These defaults are for local coursework only; replace them before any shared or deployed use.

## API

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create `{ name, email, password }`, return `201 { user, token }` |
| `POST` | `/api/auth/login` | Public | Authenticate `{ email, password }`, return `{ user, token }` |
| `GET` | `/api/auth/me` | Bearer token | Return the signed-in user's safe profile |
| `GET` | `/api/users` | Admin | List safe user profiles |
| `DELETE` | `/api/users/:id` | Admin | Delete another user; admins cannot delete themselves |

Validation errors return `400` with field details. Duplicate registration returns `409`; incorrect login credentials return the same generic `401` response. Authenticated requests use `Authorization: Bearer <token>`. JWTs expire after one hour, and authorization uses the user's current database role.

Passwords are stored as bcrypt hashes and are excluded from normal queries. User responses are serialized through `toSafeJSON()` and do not include the password hash. Public registration never accepts a role field.

## Tests

```sh
npm test
```
