const test = require("node:test");
const assert = require("node:assert/strict");
const { app, start } = require("../server");

let server;
let baseUrl;

test.before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (server) await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
});

test("private feature APIs reject requests without a bearer token", async () => {
  const paths = [
    "/api/users",
    "/api/students",
    "/api/students/stats",
    "/api/ai/config",
    "/api/chat/config",
    "/api/image/config"
  ];

  for (const path of paths) {
    const response = await fetch(`${baseUrl}${path}`);
    assert.equal(response.status, 401, `${path} should require authentication`);
  }
});

test("mutating AI routes also reject anonymous requests", async () => {
  const requests = [
    { path: "/api/content/generate", body: { type: "blog" } },
    { path: "/api/chat", body: { message: "Hello" } },
    { path: "/api/image/generate", body: { prompt: "A quiet garden" } }
  ];

  for (const request of requests) {
    const response = await fetch(`${baseUrl}${request.path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request.body)
    });
    assert.equal(response.status, 401, `${request.path} should require authentication`);
  }
});

test("registration validates input and rejects public role assignment", async () => {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "New User",
      email: "new-user@example.com",
      password: "A-valid-password-123",
      role: "admin"
    })
  });

  assert.equal(response.status, 400);
  assert.match((await response.json()).fields.role, /not supported/i);
});

test("the obsolete task-manager API is not part of the capstone", async () => {
  const response = await fetch(`${baseUrl}/api/tasks`);
  assert.equal(response.status, 404);
});

test("health reports unavailable when MongoDB is disconnected", async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { status: "unavailable", database: "disconnected" });
});

test("CORS does not grant an unconfigured browser origin", async () => {
  const response = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: "https://not-allowed.example" }
  });
  assert.equal(response.headers.get("access-control-allow-origin"), null);
});

test("production startup requires explicit CORS and Atlas configuration", async () => {
  const previous = {
    NODE_ENV: process.env.NODE_ENV,
    JWT_SECRET: process.env.JWT_SECRET,
    CORS_ORIGINS: process.env.CORS_ORIGINS,
    MONGODB_URI: process.env.MONGODB_URI,
    SEED_DEMO_USERS: process.env.SEED_DEMO_USERS
  };
  process.env.NODE_ENV = "production";
  process.env.JWT_SECRET = "test-secret-with-at-least-thirty-two-characters";
  process.env.CORS_ORIGINS = "";
  delete process.env.MONGODB_URI;
  delete process.env.SEED_DEMO_USERS;

  try {
    await assert.rejects(start(), /CORS_ORIGINS must contain explicit production origins/);
    process.env.CORS_ORIGINS = "https://aster.example";
    await assert.rejects(start(), /MONGODB_URI is required in production/);
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
