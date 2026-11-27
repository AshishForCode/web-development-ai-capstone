const mongoose = require("mongoose");
const User = require("../../Exp06-Authentication/src/models/User");

async function promoteExistingUser(email, userModel = User) {
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!normalizedEmail) {
    throw new Error("ADMIN_EMAIL must be set to an existing account email.");
  }

  const user = await userModel.findOneAndUpdate(
    { email: normalizedEmail },
    { $set: { role: "admin" } },
    { new: true, runValidators: true }
  );
  if (!user) {
    throw new Error(`No account found for ${normalizedEmail}. Register this account first.`);
  }
  return user;
}

async function main() {
  require("dotenv").config();
  const { MONGODB_URI: uri, ADMIN_EMAIL: email } = process.env;
  if (!uri) {
    throw new Error("MONGODB_URI must point to the persistent database to update.");
  }
  if (!email?.trim()) {
    throw new Error("ADMIN_EMAIL must be set to the registered account to promote.");
  }

  await mongoose.connect(uri);
  try {
    const user = await promoteExistingUser(email);
    console.log(`Administrator role granted to ${user.email}.`);
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error("Unable to provision administrator:", error.message);
    process.exitCode = 1;
  });
}

module.exports = { promoteExistingUser };
