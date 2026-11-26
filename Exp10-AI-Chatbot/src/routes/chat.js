const crypto = require("node:crypto");
const express = require("express");
const { getActiveProvider, getAssistantConfig } = require("../config/assistant");
const { buildDemoReply } = require("../faq");
const { limitReplyWords } = require("../reply");

const router = express.Router();
const sessions = new Map();
const historyLimit = 12;

function badRequest(res, message) {
  return res.status(400).json({ error: message });
}

function createSystemPrompt(config) {
  return `You are the friendly virtual helpdesk assistant of ${config.collegeName}, named ${config.assistantName}. Help visitors with admissions, courses, fees, hostels, facilities, placements, examinations, and contact details. Keep every answer under 120 words, use plain language, and be warm and professional. If you do not know a specific detail, say so and suggest emailing ${config.contactEmail}. Never invent exact dates, fees, phone numbers, or placement outcomes.`;
}

async function getOpenAIReply(messages) {
  let response;
  try {
    response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages,
        max_tokens: 300,
        temperature: 0.4
      }),
      signal: AbortSignal.timeout(30000)
    });
  } catch (error) {
    const requestError = new Error(
      error.name === "TimeoutError"
        ? "The AI provider took too long to respond. Please try again."
        : "Unable to reach the AI provider. Please try again."
    );
    requestError.status = error.name === "TimeoutError" ? 504 : 502;
    throw requestError;
  }

  if (!response.ok) {
    const providerError = new Error("The AI provider could not complete this request.");
    providerError.status = 502;
    throw providerError;
  }

  const result = await response.json();
  const reply = result.choices?.[0]?.message?.content;
  if (typeof reply !== "string" || !reply.trim()) {
    const providerError = new Error("The AI provider returned an empty response.");
    providerError.status = 502;
    throw providerError;
  }
  return reply.trim();
}

router.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

router.get("/chat/config", (req, res, next) => {
  try {
    const config = getAssistantConfig();
    const provider = getActiveProvider();
    res.json({
      provider,
      demo: provider === "demo",
      assistantName: config.assistantName,
      collegeName: config.collegeName,
      contactEmail: config.contactEmail
    });
  } catch (error) {
    next(error);
  }
});

router.post("/chat", async (req, res, next) => {
  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return badRequest(res, "Request body must be a JSON object.");
    }

    const { message, provider: requestedProvider } = req.body;
    if (typeof message !== "string" || !message.trim()) {
      return badRequest(res, "A non-empty message is required.");
    }
    if (message.length > 2000) {
      return badRequest(res, "Message must be 2000 characters or fewer.");
    }
    if (
      requestedProvider !== undefined &&
      !["openai", "demo"].includes(requestedProvider)
    ) {
      return badRequest(res, "Provider must be openai or demo.");
    }
    if (req.body.sessionId !== undefined &&
      (typeof req.body.sessionId !== "string" || !req.body.sessionId.trim() || req.body.sessionId.length > 128)) {
      return badRequest(res, "Session ID must be a non-empty string of 128 characters or fewer.");
    }

    const config = getAssistantConfig();
    const defaultProvider = getActiveProvider();
    const provider = requestedProvider || defaultProvider;
    if (provider === "openai" && !process.env.OPENAI_API_KEY) {
      return res.status(503).json({ error: "OpenAI is not configured. Use demo mode or add an API key." });
    }

    const sessionId = req.body.sessionId || crypto.randomUUID();
    const previousMessages = sessions.get(sessionId) || [];
    const messages = [
      ...previousMessages,
      { role: "user", content: message.trim() }
    ].slice(-historyLimit);

    const generatedReply = provider === "demo"
      ? buildDemoReply(message.trim(), previousMessages, config)
      : await getOpenAIReply([
          { role: "system", content: createSystemPrompt(config) },
          ...messages
        ]);
    const reply = limitReplyWords(generatedReply);

    sessions.set(sessionId, [
      ...messages,
      { role: "assistant", content: reply }
    ].slice(-historyLimit));

    res.json({ reply, sessionId, provider, demo: provider === "demo" });
  } catch (error) {
    next(error);
  }
});

router.delete("/chat/:sessionId", (req, res) => {
  sessions.delete(req.params.sessionId);
  res.status(204).end();
});

module.exports = router;
