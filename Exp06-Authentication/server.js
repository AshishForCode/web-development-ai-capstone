require("dotenv").config();

const express = require("express");
const path = require("path");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const User = require("./src/models/User");
const authRoutes = require("./src/routes/auth");
const userRoutes = require("./src/routes/users");
const { notFound, errorHandler } = require("./src/middleware/errorHandler");

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));
app.get("/api/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "unavailable",
    database: connected ? "connected" : "disconnected"
  });
});
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use(notFound);
app.use(errorHandler);

let memoryServer;
let httpServer;

async function seedDemoUsers() {
  const accounts = [
    {
      name: "Demo User",
      email: (process.env.DEMO_USER_EMAIL || "demo.user@example.com").trim().toLowerCase(),
      password: process.env.DEMO_USER_PASSWORD || "UserPass123!",
      role: "user"
    },
    {
      name: "Demo Admin",
      email: (process.env.DEMO_ADMIN_EMAIL || "demo.admin@example.com").trim().toLowerCase(),
      password: process.env.DEMO_ADMIN_PASSWORD || "AdminPass123!",
      role: "admin"
    }
  ];

  for (const account of accounts) {
    if (await User.exists({ email: account.email })) continue;
    await User.create({
      name: account.name,
      email: account.email,
      passwordHash: await bcrypt.hash(account.password, 12),
      role: account.role
    });
  }
}

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be set to a secret of at least 32 characters.");
  }

  const uri = process.env.MONGODB_URI;
  if (uri) {
    await mongoose.connect(uri);
  } else {
    const { MongoMemoryServer } = require("mongodb-memory-server");
    memoryServer = await MongoMemoryServer.create();
    await mongoose.connect(memoryServer.getUri());
    console.log("MONGODB_URI not set; using an in-memory MongoDB instance.");
  }

  await User.init();
  await seedDemoUsers();
  httpServer = app.listen(port, () => {
    console.log(`Authentication demo is running at http://localhost:${port}`);
  });
  return httpServer;
}

async function stop() {
  if (httpServer) {
    await new Promise((resolve, reject) => {
      httpServer.close((error) => error ? reject(error) : resolve());
    });
    httpServer = undefined;
  }
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = undefined;
  }
}

if (require.main === module) {
  start().catch((error) => {
    console.error("Unable to start Authentication demo:", error.message);
    process.exitCode = 1;
  });
  process.on("SIGINT", () => stop().then(() => process.exit(0)));
  process.on("SIGTERM", () => stop().then(() => process.exit(0)));
}

module.exports = { app, start, stop, seedDemoUsers };
