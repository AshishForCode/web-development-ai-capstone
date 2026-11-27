require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const swaggerUi = require("swagger-ui-express");
const productRoutes = require("./src/routes/products");
const openapi = require("./src/openapi.json");
const { notFound, errorHandler } = require("./src/middleware/errorHandler");

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json({ limit: "20kb" }));
app.get("/api/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "unavailable",
    database: connected ? "connected" : "disconnected"
  });
});
app.get("/api/openapi.json", (req, res) => res.json(openapi));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openapi, {
  customCss: `
    body::after {
      position: fixed;
      top: 14px;
      right: 14px;
      z-index: 9999;
      padding: 7px 10px;
      border: 1px solid rgba(31, 41, 55, .12);
      border-radius: 999px;
      color: rgba(31, 41, 55, .68);
      background: rgba(255, 255, 255, .72);
      content: "Ashish Sharma 23BCON1755";
      font: 500 11px/1 system-ui, sans-serif;
      letter-spacing: .03em;
      pointer-events: none;
      user-select: none;
      backdrop-filter: blur(8px);
    }
  `
}));
app.use("/api/products", productRoutes);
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

  httpServer = app.listen(port, () => {
    console.log(`Product Catalogue API is running at http://localhost:${port}`);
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
    console.error("Unable to start Product Catalogue API:", error.message);
    process.exitCode = 1;
  });
  process.on("SIGINT", () => stop().then(() => process.exit(0)));
  process.on("SIGTERM", () => stop().then(() => process.exit(0)));
}

module.exports = { app, start, stop };
