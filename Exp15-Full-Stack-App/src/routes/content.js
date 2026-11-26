const express = require("express");
const {
  buildDemoContent,
  createPrompt,
  generateContent,
  validateRequest
} = require("../../../Exp11-Content-Generator/src/generator");
const {
  generateText,
  getActiveProvider,
  getModel,
  ProviderError
} = require("../../../Exp09-AI-Text-Generation/src/providers");

const router = express.Router();

router.post("/generate", async (req, res, next) => {
  const details = validateRequest(req.body);
  if (Object.keys(details).length) {
    return res.status(400).json({ error: "Validation Error", details });
  }

  try {
    const input = {
      ...req.body,
      topic: req.body.topic.trim(),
      keyPoints: req.body.keyPoints?.trim() || ""
    };
    const provider = getActiveProvider();
    const maxTokens = {
      short: 260,
      medium: 560,
      long: 980
    }[input.length];

    if (provider === "demo") {
      return res.json({
        text: buildDemoContent(input),
        provider,
        model: getModel(provider),
        demo: true,
        type: input.type,
        maxTokens
      });
    }

    const generated = await generateText({
      prompt: createPrompt(input),
      mode: "freeform",
      requestedProvider: provider,
      maxTokens
    });
    res.json({ ...generated, type: input.type, maxTokens });
  } catch (error) {
    if (error instanceof ProviderError) {
      return res.status(error.status).json({ error: error.message });
    }
    if (error.status) return res.status(error.status).json({ error: error.message });
    next(error);
  }
});

module.exports = router;
