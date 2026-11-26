# Exp 07: RESTful APIs with Postman and Documentation

## 1. Aim

Design, implement, test, and document a RESTful product catalogue API. The API supports product CRUD, filtering, search, pagination, sorting, JSON validation errors, OpenAPI documentation, and an ordered Postman workflow.

## 2. Tools

| Tool | Purpose |
| --- | --- |
| Node.js and Express | HTTP server and REST endpoints |
| MongoDB and Mongoose | Product persistence, schema validation, and timestamps |
| MongoDB Memory Server | Local database when `MONGODB_URI` is not configured |
| Swagger UI Express | Interactive API documentation |
| OpenAPI 3.0.3 | Machine-readable API contract |
| Postman v2.1 | Ordered endpoint checks and environment variables |

## 3. Architecture / workflow

```text
Postman / API client
        |
        v
Express server (server.js)
        |-- GET /api/health
        |-- GET /api/openapi.json
        |-- /api-docs (Swagger UI)
        `-- /api/products -> product routes -> Mongoose Product -> MongoDB
                                      |
                                      `-> normalized JSON error handler
```

The server validates query parameters and product IDs before database operations. Mongoose validates product data and manages `createdAt` / `updatedAt`. Search text is escaped before it is used as a regular expression, and sort fields are restricted to a whitelist.

## 4. Procedure

| Step | Procedure | Expected result |
| --- | --- | --- |
| 1 | Install Node.js 18.17+ and run `npm install` in this folder. | Dependencies install successfully. |
| 2 | Optionally set `MONGODB_URI` in a local `.env` file. | The API uses the configured MongoDB; otherwise it starts an ephemeral local database. |
| 3 | Run `npm start` (or `npm run dev`). | Server starts at `http://localhost:3000`. |
| 4 | Open `http://localhost:3000/api-docs`. | Swagger UI displays the API contract and interactive requests. |
| 5 | Open `http://localhost:3000/api/openapi.json`. | Raw OpenAPI 3.0.3 JSON is returned. |
| 6 | Import the collection and environment from `postman/` into Postman and select the local environment. | `baseUrl` is set; `productId` is populated by the create request. |
| 7 | Run collection requests in order: health, list, create, get, update, patch, delete, invalid ID. | Expected status codes and response shapes are checked in each request. |
| 8 | Run `npm test`. | API integration checks pass. |

## 5. AI prompt used

> Design and implement a RESTful product catalogue API with required name, category, and price fields; optional description, quantity, stock status, and timestamps; CRUD endpoints; filtering, safe literal search, pagination, and whitelisted sorting. Document it using OpenAPI 3.0.3, serve Swagger UI and raw JSON, generate an ordered Postman v2.1 collection and environment, and normalize validation and cast errors as JSON 400 responses.

## 6. Output screenshot of app

The application output is the interactive Swagger UI at `http://localhost:3000/api-docs`. The screenshot below was captured from the running app and is saved as `screenshots/swagger-ui.png`.

![Swagger UI for the Product Catalogue API](screenshots/swagger-ui.png)

## 7. Conclusion

The product catalogue API demonstrates RESTful resource operations with validation, safe querying, consistent error responses, an OpenAPI contract, and an ordered Postman collection for repeatable verification.

## Product resource

| Field | Rules |
| --- | --- |
| `name` | Required string, trimmed, maximum 120 characters |
| `description` | String, maximum 2000 characters; defaults to an empty string |
| `category` | Required: `electronics`, `apparel`, `books`, or `home` |
| `price` | Required number, minimum 0 |
| `quantity` | Integer, minimum 0; defaults to 0 |
| `inStock` | Boolean; defaults to `true` |
| `createdAt`, `updatedAt` | Managed timestamps |

## Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Report API and database health |
| `GET` | `/api/products?category=&inStock=&search=&page=&limit=&sort=` | Filter and page through products |
| `GET` | `/api/products/:id` | Get a product |
| `POST` | `/api/products` | Create a product (`201` and `Location`) |
| `PUT` | `/api/products/:id` | Replace all editable fields |
| `PATCH` | `/api/products/:id` | Update supplied fields |
| `DELETE` | `/api/products/:id` | Delete a product (`204`) |

List responses use `{ "data": [], "meta": { "page": 1, "limit": 20, "total": 0, "pages": 0 } }`. Search is a case-insensitive literal match against name and description. Sort keys are `name`, `category`, `price`, `quantity`, `inStock`, `createdAt`, and `updatedAt`; prefix a key with `-` for descending order. Page size defaults to 20 and is capped at 100. Invalid values and malformed IDs return JSON `400`; valid but missing IDs return `404`.

The Postman files are `postman/Product-Catalogue.postman_collection.json` and `postman/Product-Catalogue.postman_environment.json`.
