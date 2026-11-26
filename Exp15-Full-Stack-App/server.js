require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const { requireAuth, requireRole } = require("../Exp06-Authentication/src/middleware/auth");
const { seedDemoUsers } = require("../Exp06-Authentication/server");
const User = require("../Exp06-Authentication/src/models/User");
const authRoutes = require("../Exp06-Authentication/src/routes/auth");
const userRoutes = require("../Exp06-Authentication/src/routes/users");
const Student = require("../Exp08-Student-Management/src/models/Student");
const studentRoutes = require("../Exp08-Student-Management/src/routes/students");
const chatRoutes = require("./src/routes/chat");
const contentRoutes = require("./src/routes/content");
const imageRoutes = require("./src/routes/images");
const { notFound, errorHandler } = require("../Exp06-Authentication/src/middleware/errorHandler");

const app = express();
const port = process.env.PORT || 4000;
const databases = [...new Set([mongoose, User.base, Student.base])];
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.includes(origin));
  }
}));
app.use(express.json({ limit: "10mb" }));
app.get("/api/health", (req, res) => {
  const connected = databases.every((database) => database.connection.readyState === 1);
  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "unavailable",
    database: connected ? "connected" : "disconnected"
  });
});
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/students", requireAuth, requireRole("admin"), studentRoutes);
app.use("/api/content", requireAuth, contentRoutes);
app.use("/api/image", requireAuth, imageRoutes);
app.use("/api", (req, res, next) => {
  if (req.path === "/chat" || req.path.startsWith("/chat/")) return requireAuth(req, res, next);
  next();
}, chatRoutes);
app.get("/api/ai/config", requireAuth, (req, res, next) => {
  try {
    const { getActiveProvider, getModel } = require("../Exp09-AI-Text-Generation/src/providers");
    const provider = getActiveProvider();
    res.json({ provider, model: getModel(provider), demo: provider === "demo" });
  } catch (error) {
    next(error);
  }
});
app.use(notFound);
app.use(errorHandler);

let memoryServer;
let httpServer;

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be set to a secret of at least 32 characters.");
  }
  const productionOrigins = (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (process.env.NODE_ENV === "production" &&
    (!productionOrigins.length || productionOrigins.includes("*"))) {
    throw new Error("CORS_ORIGINS must contain explicit production origins; wildcard CORS is not allowed.");
  }
  if (process.env.SEED_DEMO_USERS === "true" && process.env.NODE_ENV === "production") {
    throw new Error("SEED_DEMO_USERS cannot be enabled in production.");
  }

  let uri = process.env.MONGODB_URI;
  if (!uri && process.env.NODE_ENV !== "production") {
    const { MongoMemoryServer } = require("mongodb-memory-server");
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log("MONGODB_URI not set; using an in-memory MongoDB instance.");
  } else if (!uri) {
    throw new Error("MONGODB_URI is required in production.");
  }

  await Promise.all(databases.map((database) => database.connect(uri)));
  await Promise.all([User.init(), Student.init()]);
  if (process.env.SEED_DEMO_USERS === "true") {
    await seedDemoUsers();
  }
  httpServer = app.listen(port, () => {
    console.log(`Aster Studio API is running on port ${port}`);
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
  await Promise.all(databases.map((database) =>
    database.connection.readyState === 0 ? Promise.resolve() : database.disconnect()
  ));
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = undefined;
  }
}

if (require.main === module) {
  start().catch((error) => {
    console.error("Unable to start Aster Studio API:", error.message);
    process.exitCode = 1;
  });
  process.on("SIGINT", () => stop().then(() => process.exit(0)));
  process.on("SIGTERM", () => stop().then(() => process.exit(0)));
}

module.exports = { app, start, stop };
