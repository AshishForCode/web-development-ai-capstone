const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const { test } = require("node:test");

const taskUrl = process.env.TASK_API_URL || "http://127.0.0.1:3000";
const authUrl = process.env.AUTH_API_URL;
const studentUrl = process.env.STUDENT_API_URL;

async function jsonRequest(url, method, body, token) {
  return fetch(url, {
    method,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
}

test("configured health endpoints return 200", async () => {
  const baseUrls = [taskUrl, authUrl, studentUrl].filter(Boolean);
  for (const baseUrl of baseUrls) {
    const response = await fetch(`${baseUrl}/api/health`);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).status, "ok");
  }
});

test("task CRUD, validation, escaped search, sort allowlist, and ID handling", async () => {
  const uniqueTitle = `Exp 14 regression ${Date.now()} [literal]`;
  const createdResponse = await jsonRequest(`${taskUrl}/api/tasks`, "POST", {
    title: uniqueTitle,
    description: "API test",
    priority: "high"
  });
  assert.equal(createdResponse.status, 201);
  const created = (await createdResponse.json()).task;
  assert.equal(createdResponse.headers.get("location"), `/api/tasks/${created._id}`);

  try {
    const fetched = await fetch(`${taskUrl}/api/tasks/${created._id}`);
    assert.equal(fetched.status, 200);
    assert.equal((await fetched.json()).task.title, uniqueTitle);

    const patchedResponse = await jsonRequest(`${taskUrl}/api/tasks/${created._id}`, "PATCH", {
      done: true
    });
    assert.equal(patchedResponse.status, 200);
    assert.equal((await patchedResponse.json()).task.done, true);

    const listed = await fetch(`${taskUrl}/api/tasks?search=${encodeURIComponent("[literal]")}&limit=1`);
    assert.equal(listed.status, 200);
    assert.equal((await listed.json()).tasks.length, 1);

    const capped = await fetch(`${taskUrl}/api/tasks?limit=1000`);
    assert.equal((await capped.json()).pagination.limit, 100);
    const invalidSort = await fetch(`${taskUrl}/api/tasks?sort=title%3Bdrop`);
    assert.equal(invalidSort.status, 400);

    const invalid = await jsonRequest(`${taskUrl}/api/tasks`, "POST", { title: "" });
    assert.equal(invalid.status, 400);
    assert.equal(typeof (await invalid.json()).details.title, "string");

    const malformedId = await fetch(`${taskUrl}/api/tasks/not-an-object-id`);
    assert.equal(malformedId.status, 400);
    const missingId = await fetch(`${taskUrl}/api/tasks/${randomBytes(12).toString("hex")}`);
    assert.equal(missingId.status, 404);
  } finally {
    await fetch(`${taskUrl}/api/tasks/${created._id}`, { method: "DELETE" });
  }
});

test("auth rejects invalid fields, missing tokens, and non-admin access", {
  skip: !authUrl && "Set AUTH_API_URL to run auth API checks."
}, async () => {
  const invalid = await jsonRequest(`${authUrl}/api/auth/register`, "POST", {
    name: "",
    email: "invalid",
    password: "short"
  });
  assert.equal(invalid.status, 400);
  const fields = (await invalid.json()).fields;
  assert.equal(typeof fields.name, "string");
  assert.equal(typeof fields.email, "string");
  assert.equal(typeof fields.password, "string");

  const noToken = await fetch(`${authUrl}/api/users`);
  assert.equal(noToken.status, 401);

  const email = `exp14-${Date.now()}@example.test`;
  const registration = await jsonRequest(`${authUrl}/api/auth/register`, "POST", {
    name: "Exp 14 User",
    email,
    password: "Testing123!"
  });
  assert.equal(registration.status, 201);
  const { token } = await registration.json();
  const forbidden = await fetch(`${authUrl}/api/users`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(forbidden.status, 403);

  const duplicate = await jsonRequest(`${authUrl}/api/auth/register`, "POST", {
    name: "Duplicate User",
    email,
    password: "Testing123!"
  });
  assert.equal(duplicate.status, 409);
});

test("student CRUD returns field errors and rejects duplicate email and roll number", {
  skip: !studentUrl && "Set STUDENT_API_URL to run student API checks."
}, async () => {
  const suffix = Date.now();
  const baseStudent = {
    name: "Exp 14 Student",
    rollNo: `QA-${suffix}`,
    email: `exp14-${suffix}@example.edu`,
    course: "CSE",
    year: 2,
    gpa: 8.5
  };
  const invalid = await jsonRequest(`${studentUrl}/api/students`, "POST", {
    ...baseStudent,
    year: 5
  });
  assert.equal(invalid.status, 400);
  assert.equal(typeof (await invalid.json()).details.year, "string");

  const createdResponse = await jsonRequest(`${studentUrl}/api/students`, "POST", baseStudent);
  assert.equal(createdResponse.status, 201);
  const created = (await createdResponse.json()).student;

  try {
    const duplicateEmail = await jsonRequest(`${studentUrl}/api/students`, "POST", {
      ...baseStudent,
      rollNo: `${baseStudent.rollNo}-E`,
      email: baseStudent.email
    });
    assert.equal(duplicateEmail.status, 409);
    assert.equal((await duplicateEmail.json()).field, "email");

    const duplicateRoll = await jsonRequest(`${studentUrl}/api/students`, "POST", {
      ...baseStudent,
      email: `different-${suffix}@example.edu`
    });
    assert.equal(duplicateRoll.status, 409);
    assert.equal((await duplicateRoll.json()).field, "rollNo");

    const patched = await jsonRequest(`${studentUrl}/api/students/${created._id}`, "PATCH", {
      gpa: 9.1
    });
    assert.equal(patched.status, 200);
    assert.equal((await patched.json()).student.gpa, 9.1);
  } finally {
    await fetch(`${studentUrl}/api/students/${created._id}`, { method: "DELETE" });
  }
});
