require("dotenv").config();

const express = require("express");
const path = require("node:path");
const { generateContent, validateRequest } = require("./src/generator");

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/generate/config", (req, res) => {
  res.json({ demo: !process.env.OPENAI_API_KEY, model: process.env.OPENAI_API_KEY ? process.env.OPENAI_MODEL || "gpt-4o-mini" : "local-demo" });
});

app.post("/api/generate", async (req, res, next) => {
  const details = validateRequest(req.body);
  if (Object.keys(details).length) {
    return res.status(400).json({ error: "Validation Error", details });
  }

  try {
    const result = await generateContent(req.body);
    res.json(result);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    next(error);
  }
});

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
    console.log(`Content Studio is running at http://localhost:${port}`);
  });
}

module.exports = app;
