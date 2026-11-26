const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { app } = require("../server");
const Student = require("../src/models/Student");
const { seedStudents } = require("../src/seed");

let database;
let server;
let baseUrl;

before(async () => {
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await Student.init();
  await seedStudents();
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
  await mongoose.disconnect();
  if (database) await database.stop();
});

async function createStudent(overrides = {}) {
  const index = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const values = {
    name: "Test Student",
    rollNo: `TST-${index}`.slice(0, 20).toUpperCase(),
    email: `test-${index}@example.edu`,
    course: "CSE",
    year: 2,
    gpa: 8.5,
    ...overrides
  };
  return fetch(`${baseUrl}/api/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values)
  });
}

test("seeding is idempotent and list queries are paginated", async () => {
  await seedStudents();
  assert.equal(await Student.countDocuments(), 6);
  const indexes = await Student.collection.indexes();
  assert.ok(indexes.some((index) => index.key.course === 1 && index.key.gpa === -1));
  const response = await fetch(`${baseUrl}/api/students?limit=1000&sort=-gpa`);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.students.length, 6);
  assert.equal(result.pagination.limit, 100);
  assert.ok(result.students[0].gpa >= result.students[1].gpa);
});

test("stats is routed before IDs and returns aggregation totals", async () => {
  const response = await fetch(`${baseUrl}/api/students/stats`);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.total, 6);
  assert.equal(result.perCourse.reduce((sum, course) => sum + course.count, 0), 6);
  assert.ok(result.perCourse.every((course) => Number.isFinite(course.averageGpa)));
});

test("invalid IDs, validation errors, and duplicate fields have clear responses", async () => {
  const invalidId = await fetch(`${baseUrl}/api/students/not-an-object-id`);
  assert.equal(invalidId.status, 400);

  const invalidStudent = await createStudent({ year: 5 });
  assert.equal(invalidStudent.status, 400);
  const validation = await invalidStudent.json();
  assert.equal(validation.error, "Validation Error");
  assert.equal(typeof validation.details.year, "string");

  const duplicate = await createStudent({ rollNo: "CSE-2024-01" });
  assert.equal(duplicate.status, 409);
  assert.equal((await duplicate.json()).field, "rollNo");

  const duplicateEmail = await createStudent({ email: "aarav.sharma@example.edu" });
  assert.equal(duplicateEmail.status, 409);
  assert.equal((await duplicateEmail.json()).field, "email");
});

test("student CRUD, case normalization, filters, and literal search", async () => {
  const create = await createStudent({
    name: "New Student",
    rollNo: "new-2025-01",
    email: "NEW.STUDENT@EXAMPLE.EDU",
    course: "ME"
  });
  assert.equal(create.status, 201);
  const created = (await create.json()).student;
  assert.equal(created.rollNo, "NEW-2025-01");
  assert.equal(created.email, "new.student@example.edu");

  const filtered = await fetch(`${baseUrl}/api/students?course=ME&search=New%20Student`);
  assert.equal((await filtered.json()).students.length, 1);

  const patch = await fetch(`${baseUrl}/api/students/${created._id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ gpa: 9.2 })
  });
  assert.equal(patch.status, 200);
  assert.equal((await patch.json()).student.gpa, 9.2);

  const replace = await fetch(`${baseUrl}/api/students/${created._id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Replaced Student",
      rollNo: "NEW-2025-01",
      email: "new.student@example.edu",
      course: "ME",
      year: 3,
      gpa: 8.8
    })
  });
  assert.equal(replace.status, 200);

  const remove = await fetch(`${baseUrl}/api/students/${created._id}`, { method: "DELETE" });
  assert.equal(remove.status, 204);
  assert.equal(await remove.text(), "");
});
