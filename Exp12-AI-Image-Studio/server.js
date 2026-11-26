require("dotenv").config();

const express = require("express");
const path = require("node:path");
const {
  ApiError,
  captionImage,
  enhancePrompt,
  generateImage,
  validateCaptionRequest,
  validateEnhanceRequest,
  validateGenerateRequest
} = require("./src/image");

const app = express();
const port = process.env.PORT || 3012;

app.use(express.json({ limit: "10mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/image/config", (req, res) => {
  res.json({
    defaultProvider: "pollinations",
    captionEnabled: Boolean(process.env.GEMINI_API_KEY)
  });
});

app.post("/api/image/generate", async (req, res, next) => {
  const details = validateGenerateRequest(req.body);
  if (Object.keys(details).length) {
    return res.status(400).json({ error: "Validation Error", details });
  }

  try {
    res.json(await generateImage(req.body));
  } catch (error) {
    if (error instanceof ApiError) return res.status(error.status).json({ error: error.message });
    next(error);
  }
});

app.post("/api/image/enhance", async (req, res, next) => {
  const details = validateEnhanceRequest(req.body);
  if (Object.keys(details).length) {
    return res.status(400).json({ error: "Validation Error", details });
  }

  try {
    res.json({ prompt: await enhancePrompt(req.body.prompt.trim()) });
  } catch (error) {
    if (error instanceof ApiError) return res.status(error.status).json({ error: error.message });
    next(error);
  }
});

app.post("/api/image/caption", async (req, res, next) => {
  const details = validateCaptionRequest(req.body);
  if (Object.keys(details).length) {
    return res.status(400).json({ error: "Validation Error", details });
  }

  try {
    res.json({ caption: await captionImage(req.body) });
  } catch (error) {
    if (error instanceof ApiError) return res.status(error.status).json({ error: error.message });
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
    console.log(`AI Image Studio is running at http://localhost:${port}`);
  });
}

module.exports = app;
