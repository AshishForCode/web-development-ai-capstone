import test from "node:test";
import assert from "node:assert/strict";
import { validateContact, validateEmail, MIN_MESSAGE_LENGTH } from "./validation.js";

test("email validator trims whitespace and rejects malformed addresses", () => {
  assert.equal(validateEmail("  hello@example.com "), true);
  assert.equal(validateEmail("hello@"), false);
  assert.equal(validateEmail(""), false);
});

test("contact validator requires fields and enforces message length", () => {
  const errors = validateContact({ name: "", email: "wrong", phone: "", subject: "", message: "Too short" });
  assert.deepEqual(Object.keys(errors), ["name", "email", "subject", "message"]);
  assert.equal(errors.email, "Please enter a valid email address.");
  assert.match(errors.message, new RegExp(String(MIN_MESSAGE_LENGTH)));
});

test("contact validator accepts valid data and an omitted optional phone", () => {
  assert.deepEqual(validateContact({
    name: "Riley Park",
    email: "riley@example.com",
    phone: "",
    subject: "Product question",
    message: "I would love to know more about the new collection.",
  }), {});
});

test("contact validator checks a supplied phone number", () => {
  const errors = validateContact({
    name: "Riley",
    email: "riley@example.com",
    phone: "call me",
    subject: "Something else",
    message: "This message is long enough to pass.",
  });
  assert.equal(errors.phone, "Please enter a valid phone number.");
  assert.equal(validateContact({
    name: "Riley",
    email: "riley@example.com",
    phone: "1      2",
    subject: "Something else",
    message: "This message is long enough to pass.",
  }).phone, "Please enter a valid phone number.");
});
