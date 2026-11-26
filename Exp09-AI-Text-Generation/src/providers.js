const PROVIDERS = ["openai", "gemini", "demo"];
const MODES = ["freeform", "summarize", "rewrite", "brainstorm", "explain"];

const SYSTEM_PROMPTS = {
  freeform: "You are a concise, friendly assistant. Answer clearly and directly.",
  summarize: "Summarize the input in 3–6 tight bullets. Keep every key fact.",
  rewrite: "Rewrite the input to be clearer and more polished, keeping a similar length and preserving its meaning.",
  brainstorm: "Generate 6–8 distinct ideas. Give each idea a one-line rationale.",
  explain: "Explain the input for a beginner, include one analogy, and use under 150 words."
};

class ProviderError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = "ProviderError";
    this.status = status;
  }
}

function getModel(provider) {
  if (provider === "openai") return process.env.OPENAI_MODEL || "gpt-4o-mini";
  if (provider === "gemini") return process.env.GEMINI_MODEL || "gemini-2.0-flash";
  return "local-demo";
}

function getActiveProvider() {
  const configuredProvider = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (configuredProvider) {
    if (!PROVIDERS.includes(configuredProvider)) {
      throw new ProviderError("AI_PROVIDER must be openai, gemini, or demo.", 503);
    }
    return configuredProvider;
  }
  if (process.env.OPENAI_API_KEY) return "openai";
  if (process.env.GEMINI_API_KEY) return "gemini";
  return "demo";
}

function selectProvider(requestedProvider) {
  return requestedProvider || getActiveProvider();
}

function splitIntoChunks(text, count) {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks = [];
  for (let index = 0; index < count; index += 1) {
    const start = Math.floor(index * words.length / count);
    const end = Math.floor((index + 1) * words.length / count);
    chunks.push(words.slice(start, end).join(" "));
  }
  return chunks.filter(Boolean);
}

function buildDemoText(prompt, mode) {
  const cleanedPrompt = prompt.trim();
  if (mode === "summarize") {
    const facts = splitIntoChunks(cleanedPrompt, 3);
    while (facts.length < 3) facts.push(`Key point: ${cleanedPrompt}`);
    return facts.map((fact) => `- ${fact}`).join("\n");
  }
  if (mode === "rewrite") {
    return `A clearer version: ${cleanedPrompt}`;
  }
  if (mode === "brainstorm") {
    const topic = cleanedPrompt.replace(/[.!?]+$/, "");
    return [
      `1. Start small — test a focused version of ${topic} before scaling.`,
      `2. Ask the audience — gather feedback to uncover useful improvements.`,
      `3. Make a checklist — turn the goal into clear, manageable steps.`,
      `4. Try a new format — present ${topic} in a more engaging way.`,
      `5. Collaborate — combine different perspectives to strengthen the result.`,
      `6. Measure progress — track a simple signal to learn what works.`
    ].join("\n");
  }
  if (mode === "explain") {
    const keyIdea = cleanedPrompt.split(/\s+/).slice(0, 110).join(" ");
    return `${keyIdea} Think of it like a map: it shows the important parts and how they connect. Start with the main idea, then notice how each detail supports it.`;
  }
  return `Here’s a concise starting point: ${cleanedPrompt}`;
}

async function readProviderError(response, provider) {
  let message = "";
  try {
    const body = await response.json();
    message = body.error?.message;
  } catch {
    message = "";
  }
  const providerName = provider === "openai" ? "OpenAI" : "Gemini";
  return new ProviderError(
    message
      ? `${providerName} error: ${message}`
      : `${providerName} returned HTTP ${response.status}. Check the API key, model, and provider settings.`
  );
}

async function requestProvider(provider, model, prompt, mode, maxTokens) {
  if (provider === "openai" && !process.env.OPENAI_API_KEY) {
    throw new ProviderError("OpenAI is selected but OPENAI_API_KEY is not configured.", 503);
  }
  if (provider === "gemini" && !process.env.GEMINI_API_KEY) {
    throw new ProviderError("Gemini is selected but GEMINI_API_KEY is not configured.", 503);
  }

  const systemPrompt = SYSTEM_PROMPTS[mode];
  const url = provider === "openai"
    ? "https://api.openai.com/v1/chat/completions"
    : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;
  const options = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(30000)
  };

  if (provider === "openai") {
    options.headers.Authorization = `Bearer ${process.env.OPENAI_API_KEY}`;
    options.body = JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt }
      ],
      max_tokens: maxTokens
    });
  } else {
    options.body = JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: maxTokens }
    });
  }

  let response;
  try {
    response = await fetch(url, options);
  } catch (error) {
    const timedOut = error.name === "TimeoutError";
    throw new ProviderError(
      timedOut
        ? `${provider === "openai" ? "OpenAI" : "Gemini"} took too long to respond. Please try again.`
        : `Unable to reach ${provider === "openai" ? "OpenAI" : "Gemini"}. Check your network connection and try again.`,
      timedOut ? 504 : 502
    );
  }

  if (!response.ok) throw await readProviderError(response, provider);

  let result;
  try {
    result = await response.json();
  } catch {
    throw new ProviderError(`${provider === "openai" ? "OpenAI" : "Gemini"} returned an unreadable response.`);
  }
  const text = provider === "openai"
    ? result.choices?.[0]?.message?.content
    : result.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("");
  if (typeof text !== "string" || !text.trim()) {
    throw new ProviderError(`${provider === "openai" ? "OpenAI" : "Gemini"} returned an empty response.`);
  }
  return text.trim();
}

async function generateText({ prompt, mode, requestedProvider, maxTokens }) {
  const provider = selectProvider(requestedProvider);
  const model = getModel(provider);
  const demo = provider === "demo";
  const text = demo
    ? buildDemoText(prompt, mode)
    : await requestProvider(provider, model, prompt, mode, maxTokens);
  return { text, provider, model, demo, mode };
}

module.exports = {
  MODES,
  PROVIDERS,
  ProviderError,
  buildDemoText,
  generateText,
  getActiveProvider,
  getModel
};
