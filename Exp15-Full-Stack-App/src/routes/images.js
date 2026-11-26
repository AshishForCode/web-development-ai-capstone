const express = require("express");
const imageStudio = require("../../../Exp12-AI-Image-Studio/src/image");

const router = express.Router();

router.get("/config", (req, res) => {
  res.json({
    defaultProvider: "pollinations",
    demo: false,
    captionEnabled: Boolean(process.env.GEMINI_API_KEY)
  });
});

router.post("/generate", async (req, res, next) => {
  const details = imageStudio.validateGenerateRequest(req.body);
  if (Object.keys(details).length) {
    return res.status(400).json({ error: "Validation Error", details });
  }
  try {
    res.json(await imageStudio.generateImage(req.body));
  } catch (error) {
    if (error instanceof imageStudio.ApiError) {
      return res.status(error.status).json({ error: error.message });
    }
    next(error);
  }
});

router.post("/enhance", async (req, res, next) => {
  const details = imageStudio.validateEnhanceRequest(req.body);
  if (Object.keys(details).length) {
    return res.status(400).json({ error: "Validation Error", details });
  }
  try {
    res.json({ prompt: await imageStudio.enhancePrompt(req.body.prompt.trim()) });
  } catch (error) {
    if (error instanceof imageStudio.ApiError) {
      return res.status(error.status).json({ error: error.message });
    }
    next(error);
  }
});

router.post("/caption", async (req, res, next) => {
  const details = imageStudio.validateCaptionRequest(req.body);
  if (Object.keys(details).length) {
    return res.status(400).json({ error: "Validation Error", details });
  }
  try {
    res.json({ caption: await imageStudio.captionImage(req.body) });
  } catch (error) {
    if (error instanceof imageStudio.ApiError) {
      return res.status(error.status).json({ error: error.message });
    }
    next(error);
  }
});

module.exports = router;
