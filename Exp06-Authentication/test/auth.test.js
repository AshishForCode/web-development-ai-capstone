process.env.JWT_SECRET = "test-secret-with-more-than-thirty-two-characters";
process.env.DEMO_USER_EMAIL = "seed.user@example.test";
process.env.DEMO_USER_PASSWORD = "SeedUserPass123!";
process.env.DEMO_ADMIN_EMAIL = "seed.admin@example.test";
process.env.DEMO_ADMIN_PASSWORD = "SeedAdminPass123!";

const { after, before, beforeEach, test } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");
const User = require("../src/models/User");
const { app, seedDemoUsers } = require("../server");

let mongo;
let admin;
let regularUser;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await User.init();
});

beforeEach(async () => {
  await User.deleteMany({});
  const passwordHash = await bcrypt.hash("Password123!", 4);
  [regularUser, admin] = await User.create([
    { name: "Regular User", email: "user@example.com", passwordHash },
    { name: "Admin User", email: "admin@example.com", passwordHash, role: "admin" }
  ]);
});

after(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

test("registers with a bcrypt hash, safe user response, and an expiring token", async () => {
  const response = await request(app)
    .post("/api/auth/register")
    .send({ name: "New Person", email: "NEW@example.com", password: "Password123!" });

  assert.equal(response.status, 201);
  assert.equal(response.body.user.email, "new@example.com");
  assert.equal(Object.hasOwn(response.body.user, "passwordHash"), false);
  assert.ok(response.body.token);
  const tokenClaims = jwt.decode(response.body.token);
  assert.equal(tokenClaims.exp - tokenClaims.iat, 60 * 60);
  const savedUser = await User.findOne({ email: "new@example.com" }).select("+passwordHash");
  assert.notEqual(savedUser.passwordHash, "Password123!");
  assert.equal(await bcrypt.compare("Password123!", savedUser.passwordHash), true);
});

test("rejects duplicate registration and gives a generic login failure", async () => {
  const duplicate = await request(app)
    .post("/api/auth/register")
    .send({ name: "Again", email: "USER@example.com", password: "Password123!" });
  const wrongLogin = await request(app)
    .post("/api/auth/login")
    .send({ email: "user@example.com", password: "wrong-password" });
  const missingLogin = await request(app)
    .post("/api/auth/login")
    .send({ email: "nobody@example.com", password: "Password123!" });

  assert.equal(duplicate.status, 409);
  assert.equal(wrongLogin.status, 401);
  assert.equal(wrongLogin.body.error, missingLogin.body.error);
});

test("requires bearer auth and denies non-admin access to the user directory", async () => {
  const noToken = await request(app).get("/api/auth/me");
  const invalidToken = await request(app)
    .get("/api/auth/me")
    .set("Authorization", "Bearer not-a-valid-token");
  const login = await request(app)
    .post("/api/auth/login")
    .send({ email: "user@example.com", password: "Password123!" });
  const me = await request(app)
    .get("/api/auth/me")
    .set("Authorization", `Bearer ${login.body.token}`);
  const users = await request(app)
    .get("/api/users")
    .set("Authorization", `Bearer ${login.body.token}`);

  assert.equal(noToken.status, 401);
  assert.equal(invalidToken.status, 401);
  assert.equal(me.status, 200);
  assert.equal(Object.hasOwn(me.body.user, "passwordHash"), false);
  assert.equal(users.status, 403);
});

test("public registration cannot grant an admin role", async () => {
  const response = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Escalation Attempt",
      email: "new@example.com",
      password: "Password123!",
      role: "admin"
    });

  assert.equal(response.status, 400);
  assert.equal(await User.exists({ email: "new@example.com" }), null);
});

test("seeds one user and one admin account idempotently with hashed passwords", async () => {
  await User.deleteMany({});
  await seedDemoUsers();
  await seedDemoUsers();

  const users = await User.find().sort({ role: 1 });
  const adminUser = await User.findOne({ email: "seed.admin@example.test" }).select("+passwordHash");
  const regularUser = await User.findOne({ email: "seed.user@example.test" }).select("+passwordHash");
  assert.equal(users.length, 2);
  assert.equal(adminUser.role, "admin");
  assert.equal(regularUser.role, "user");
  assert.equal(await bcrypt.compare("SeedAdminPass123!", adminUser.passwordHash), true);
  assert.equal(await bcrypt.compare("SeedUserPass123!", regularUser.passwordHash), true);
});

test("admins can list safe user records but cannot delete themselves", async () => {
  const login = await request(app)
    .post("/api/auth/login")
    .send({ email: "admin@example.com", password: "Password123!" });
  const users = await request(app)
    .get("/api/users")
    .set("Authorization", `Bearer ${login.body.token}`);
  const selfDelete = await request(app)
    .delete(`/api/users/${admin.id.toUpperCase()}`)
    .set("Authorization", `Bearer ${login.body.token}`);

  assert.equal(users.status, 200);
  assert.equal(users.body.users.length, 2);
  assert.equal(users.body.users.some((user) => Object.hasOwn(user, "passwordHash")), false);
  assert.equal(selfDelete.status, 400);
  assert.ok(await User.findById(admin.id));
});

test("admins can delete another account and the removed account's token stops working", async () => {
  const adminLogin = await request(app)
    .post("/api/auth/login")
    .send({ email: "admin@example.com", password: "Password123!" });
  const userLogin = await request(app)
    .post("/api/auth/login")
    .send({ email: "user@example.com", password: "Password123!" });
  const deleted = await request(app)
    .delete(`/api/users/${regularUser.id}`)
    .set("Authorization", `Bearer ${adminLogin.body.token}`);
  const staleToken = await request(app)
    .get("/api/auth/me")
    .set("Authorization", `Bearer ${userLogin.body.token}`);

  assert.equal(deleted.status, 204);
  assert.equal(staleToken.status, 401);
});
