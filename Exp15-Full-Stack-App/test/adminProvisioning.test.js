const test = require("node:test");
const assert = require("node:assert/strict");
const { promoteExistingUser } = require("../scripts/provision-admin");

test("promotes only an existing account and normalizes its email", async () => {
  let update;
  const account = { email: "admin@example.com", role: "admin" };
  const userModel = {
    async findOneAndUpdate(...args) {
      update = args;
      return account;
    }
  };

  const result = await promoteExistingUser("  Admin@Example.com ", userModel);

  assert.equal(result, account);
  assert.deepEqual(update, [
    { email: "admin@example.com" },
    { $set: { role: "admin" } },
    { new: true, runValidators: true }
  ]);
});

test("does not create an account when the email is not registered", async () => {
  const userModel = { findOneAndUpdate: async () => null };

  await assert.rejects(
    promoteExistingUser("missing@example.com", userModel),
    /No account found for missing@example\.com/
  );
});
