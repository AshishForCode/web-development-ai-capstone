require("dotenv").config();

const express = require("express");
const path = require("node:path");
const generateRoutes = require("./src/routes/generate");

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));
app.use("/api/generate", generateRoutes);
app.use((req, res) => {
  res.status(404).json({ error: "Not Found" });
});
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      error: "Validation Error",
      details: { body: "Request body must contain valid JSON." }
    });
  }
  if (error.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body is too large." });
  }
  console.error("Request failed:", error.message);
  res.status(error.status || 500).json({ error: error.message || "Internal Server Error" });
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`AI Text Studio is running at http://localhost:${port}`);
  });
}

module.exports = app;
