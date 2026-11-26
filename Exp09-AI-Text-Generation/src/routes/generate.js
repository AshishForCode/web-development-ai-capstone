const express = require("express");
const {
  MODES,
  PROVIDERS,
  ProviderError,
  generateText,
  getActiveProvider,
  getModel
} = require("../providers");

const router = express.Router();
const MIN_TOKENS = 32;
const MAX_TOKENS = 2000;

router.get("/config", (req, res, next) => {
  try {
    const provider = getActiveProvider();
    res.json({
      provider,
      demo: provider === "demo",
      model: getModel(provider)
    });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  const details = {};
  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({
      error: "Validation Error",
      details: { body: "Request body must be a JSON object." }
    });
  }

  if (typeof body.prompt !== "string" || body.prompt.trim().length < 4 || body.prompt.length > 4000) {
    details.prompt = "Prompt must contain 4–4000 characters.";
  }
  if (body.mode !== undefined && !MODES.includes(body.mode)) {
    details.mode = `Mode must be one of: ${MODES.join(", ")}.`;
  }
  if (body.provider !== undefined && !PROVIDERS.includes(body.provider)) {
    details.provider = `Provider must be one of: ${PROVIDERS.join(", ")}.`;
  }
  if (
    body.maxTokens !== undefined &&
    (!Number.isInteger(body.maxTokens) || body.maxTokens < MIN_TOKENS || body.maxTokens > MAX_TOKENS)
  ) {
    details.maxTokens = `maxTokens must be an integer from ${MIN_TOKENS} to ${MAX_TOKENS}.`;
  }
  if (Object.keys(details).length) {
    return res.status(400).json({ error: "Validation Error", details });
  }

  try {
    const result = await generateText({
      prompt: body.prompt.trim(),
      mode: body.mode || "freeform",
      requestedProvider: body.provider,
      maxTokens: body.maxTokens || 600
    });
    res.json(result);
  } catch (error) {
    if (error instanceof ProviderError) {
      return res.status(error.status).json({ error: error.message });
    }
    next(error);
  }
});

module.exports = router;
