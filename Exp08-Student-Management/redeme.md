# Experiment 8: Student Management System

## 1. Aim

Build, debug, and optimize a student management system using Express.js and MongoDB. The application supports student CRUD, search, course filtering, pagination, sorting, aggregated academic statistics, and an interactive browser interface.

## 2. Tools

| Tool | Purpose |
| --- | --- |
| Node.js and npm | JavaScript runtime and dependency management |
| Express.js | REST API and static UI server |
| MongoDB and Mongoose | Persistence, schema validation, indexes, and aggregation |
| MongoDB Memory Server | Ephemeral local database for development and tests when `MONGODB_URI` is unset |
| HTML, CSS, and JavaScript | Responsive student directory and CRUD interface |
| Node.js test runner | API integration tests |

## 3. Architecture / Workflow

The browser UI is served from `public/` by Express and calls `/api/students`. The student router validates input and IDs, then uses the Mongoose model for persistence. The model enforces field rules and indexes. On startup, the server connects to MongoDB, builds model indexes with `Student.init()`, and seeds six demo students using upserts that only insert missing records. The `/stats` route groups records by course in MongoDB and returns counts and average GPA.

Request workflow:

1. Start the server and connect to MongoDB.
2. Build indexes and idempotently insert missing demo records.
3. Serve the UI and REST endpoints.
4. Search/filter/paginate student records; reads use `.lean()`.
5. Validate mutations and return normalized validation, duplicate, and invalid-ID errors.

### Debugging fixes

| Issue | Root cause | Fix |
| --- | --- | --- |
| Malformed ObjectId crashes a request | Mongoose receives an invalid identifier and can throw a cast error during lookup. | Validate with `mongoose.isObjectIdOrHexString()` before any query and return HTTP 400. |
| Duplicate roll number/email gives an unclear response | MongoDB unique-index violations arrive as a raw `E11000` error. | Detect code `11000`, identify the indexed field from `keyPattern`/`keyValue`, and return HTTP 409 with that field. |
| ValidationError response shape is awkward | Raw Mongoose errors expose nested error objects that are inconvenient for clients. | Map to `{ error: "Validation Error", details: { field: message } }`. |
| `/stats` returns 404 or a cast error | The `/:id` route can match `stats` and attempt to cast it as an ObjectId. | Register `/stats` before `/:id`. |
| Unused aggregation runs on every list request | Aggregation work was performed on the list code path even though list results did not need it. | Remove that work; aggregation runs only for `/stats`. |

## 4. Procedure

| Step | Procedure | Result |
| --- | --- | --- |
| 1 | Install dependencies with `npm install`. | Express, Mongoose, and test dependencies are installed. |
| 2 | Set `MONGODB_URI` optionally; otherwise use the local in-memory MongoDB instance. | Database connection is configured. |
| 3 | Run `npm start` (or `npm run dev`). | Indexes are built and six demo students are seeded without duplicating existing records. |
| 4 | Open `http://localhost:3000`. | Student dashboard, statistics, and student directory are displayed. |
| 5 | Search, choose a course chip, or page through the directory. | Results are filtered and paginated by the API. |
| 6 | Add, edit, or delete a student. | CRUD requests update the MongoDB records and refresh the dashboard. |
| 7 | Run `npm test`. | API, validation, indexing-dependent uniqueness, seeding, and CRUD checks are exercised. |

## 5. AI prompt used

> Build a Student Management System with Express.js and MongoDB. Create a Student model with required name (maximum 80 characters), unique uppercase roll number matching `/^[A-Z0-9-]{3,20}$/`, unique lowercase validated email, course restricted to CSE/ECE/ME/CE, integer year from 1–4, GPA from 0–10, timestamps, and a compound course/GPA index. Seed six demo students idempotently. Implement list/search/course-filter/pagination/sort, aggregation stats, get-by-ID, create, replace, patch, and delete routes. Fix malformed ObjectIds, duplicate fields, validation response shape, stats route ordering, and unnecessary aggregation. Build indexes at startup, use lean reads, cap page size at 100, whitelist sort fields, and provide a responsive UI with a student table, search, course filters, add/edit/delete, and statistics.

## 6. Output screenshot of app

![Student Management dashboard](screenshots/student-management.png)

The screenshot is captured from the running local application.

## 7. Conclusion

The experiment delivers a full-stack student management application with constrained and indexed data, safe API errors, efficient list queries, repeatable demo data, MongoDB aggregation statistics, and a responsive CRUD interface.
