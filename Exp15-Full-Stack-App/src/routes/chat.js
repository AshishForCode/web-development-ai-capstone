const crypto = require("node:crypto");
const express = require("express");
const { buildDemoReply } = require("../../../Exp10-AI-Chatbot/src/faq");
const { getAssistantConfig } = require("../../../Exp10-AI-Chatbot/src/config/assistant");
const { limitReplyWords } = require("../../../Exp10-AI-Chatbot/src/reply");
const {
  generateText,
  getActiveProvider,
  getModel,
  ProviderError
} = require("../../../Exp09-AI-Text-Generation/src/providers");

const router = express.Router();
const sessions = new Map();
const historyLimit = 12;

router.get("/chat/config", (req, res, next) => {
  try {
    const provider = getActiveProvider();
    res.json({
      provider,
      model: getModel(provider),
      demo: provider === "demo",
      assistantName: process.env.ASSISTANT_NAME || "Aster Guide"
    });
  } catch (error) {
    next(error);
  }
});

router.post("/chat", async (req, res, next) => {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return res.status(400).json({ error: "Request body must be a JSON object." });
  }
  const { message, sessionId } = req.body;
  if (typeof message !== "string" || !message.trim() || message.length > 2000) {
    return res.status(400).json({ error: "Message must contain 1–2,000 characters." });
  }
  if (sessionId !== undefined &&
    (typeof sessionId !== "string" || !sessionId.trim() || sessionId.length > 128)) {
    return res.status(400).json({ error: "Session ID must be a non-empty string of 128 characters or fewer." });
  }

  try {
    const config = getAssistantConfig();
    const provider = getActiveProvider();
    const id = sessionId || crypto.randomUUID();
    const previousMessages = sessions.get(id) || [];
    const history = [...previousMessages, { role: "user", content: message.trim() }].slice(-historyLimit);
    let reply;

    if (provider === "demo") {
      reply = buildDemoReply(message.trim(), previousMessages, {
        ...config,
        assistantName: process.env.ASSISTANT_NAME || "Aster Guide",
        collegeName: process.env.COLLEGE_NAME || "Aster Studio",
        contactEmail: process.env.CONTACT_EMAIL || "support@example.com"
      });
    } else {
      const context = history.map((entry) => `${entry.role}: ${entry.content}`).join("\n");
      const result = await generateText({
        prompt: `You are a friendly helpdesk assistant for ${process.env.COLLEGE_NAME || "Aster Studio"}. Answer accurately and concisely. If you do not know a specific detail, say so and direct the user to ${process.env.CONTACT_EMAIL || "support@example.com"}.\n\nConversation:\n${context}`,
        mode: "freeform",
        requestedProvider: provider,
        maxTokens: 400
      });
      reply = result.text;
    }

    const limitedReply = limitReplyWords(reply);
    sessions.set(id, [...history, { role: "assistant", content: limitedReply }].slice(-historyLimit));
    res.json({ reply: limitedReply, sessionId: id, provider, demo: provider === "demo" });
  } catch (error) {
    if (error instanceof ProviderError) {
      return res.status(error.status).json({ error: error.message });
    }
    next(error);
  }
});

router.delete("/chat/:sessionId", (req, res) => {
  sessions.delete(req.params.sessionId);
  res.status(204).end();
});

module.exports = router;
