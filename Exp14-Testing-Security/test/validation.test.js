const assert = require("node:assert/strict");
const { test } = require("node:test");
const { validateCredentials } = require("../../Exp06-Authentication/src/validation");

function getValidationFields(callback) {
  try {
    callback();
  } catch (error) {
    return error.fields;
  }
  assert.fail("Expected credentials to be rejected.");
}

test("accepts valid credentials at name and password boundaries", () => {
  assert.doesNotThrow(() => validateCredentials({
    name: "N".repeat(60),
    email: "student@example.edu",
    password: "p".repeat(8)
  }, true));
  assert.doesNotThrow(() => validateCredentials({
    name: "Student",
    email: "student@example.edu",
    password: "p".repeat(72)
  }, true));
});

test("rejects missing and malformed fields with per-field validation details", () => {
  const fields = getValidationFields(() => validateCredentials({
    name: " ",
    email: "not-an-email",
    password: "short"
  }, true));

  assert.equal(typeof fields.name, "string");
  assert.equal(typeof fields.email, "string");
  assert.equal(typeof fields.password, "string");
});

test("rejects values just outside name, password-length, and bcrypt byte limits", () => {
  const nameFields = getValidationFields(() => validateCredentials({
    name: "N".repeat(61),
    email: "student@example.edu",
    password: "p".repeat(8)
  }, true));
  const shortPasswordFields = getValidationFields(() => validateCredentials({
    name: "Student",
    email: "student@example.edu",
    password: "p".repeat(7)
  }, true));
  const longPasswordFields = getValidationFields(() => validateCredentials({
    name: "Student",
    email: "student@example.edu",
    password: "p".repeat(73)
  }, true));

  assert.equal(typeof nameFields.name, "string");
  assert.equal(typeof shortPasswordFields.password, "string");
  assert.equal(typeof longPasswordFields.password, "string");
});
