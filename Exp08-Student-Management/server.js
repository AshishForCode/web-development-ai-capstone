require("dotenv").config();

const express = require("express");
const path = require("path");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const studentRoutes = require("./src/routes/students");
const { seedStudents } = require("./src/seed");
const { notFound, errorHandler } = require("./src/middleware/errorHandler");

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));
app.get("/api/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "unavailable",
    database: connected ? "connected" : "disconnected"
  });
});
app.use("/api/students", studentRoutes);
app.use(notFound);
app.use(errorHandler);

let memoryServer;
let httpServer;

async function start() {
  if (mongoose.connection.readyState !== 1) {
    if (process.env.MONGODB_URI) {
      await mongoose.connect(process.env.MONGODB_URI);
    } else {
      memoryServer = await MongoMemoryServer.create();
      await mongoose.connect(memoryServer.getUri());
      console.log("MONGODB_URI not set; using an in-memory MongoDB instance.");
    }
  }

  await mongoose.model("Student").init();
  await seedStudents();

  httpServer = app.listen(port, () => {
    console.log(`Student Management System is running at http://localhost:${port}`);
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
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = undefined;
  }
}

if (require.main === module) {
  start().catch((error) => {
    console.error("Unable to start Student Management System:", error.message);
    process.exitCode = 1;
  });
  process.on("SIGINT", () => stop().then(() => process.exit(0)));
  process.on("SIGTERM", () => stop().then(() => process.exit(0)));
}

module.exports = { app, start, stop };
