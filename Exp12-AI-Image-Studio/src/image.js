const crypto = require("node:crypto");

const STYLES = {
  photoreal: "photorealistic, 8k, sharp focus, natural lighting",
  "3d": "3D render, octane, soft studio lighting, high detail",
  watercolor: "watercolor painting, soft brush strokes, paper texture",
  anime: "anime style, vibrant colors, clean line art",
  neon: "cyberpunk neon aesthetic, dramatic lighting, high contrast",
  pixel: "pixel art, 16-bit retro game style"
};
const ASPECTS = {
  square: { width: 1024, height: 1024, openai: "1024x1024" },
  portrait: { width: 768, height: 1152, openai: "1024x1792" },
  landscape: { width: 1152, height: 768, openai: "1792x1024" }
};
const PROVIDERS = ["pollinations", "openai", "demo"];
const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_IMAGE_BYTES = 7 * 1024 * 1024;

class ApiError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateGenerateRequest(body) {
  const details = {};
  if (!isObject(body)) return { body: "Request body must be a JSON object." };
  if (typeof body.prompt !== "string" || body.prompt.trim().length < 3 || body.prompt.length > 1000) {
    details.prompt = "Prompt must contain 3–1,000 characters.";
  }
  if (body.style !== undefined && !Object.hasOwn(STYLES, body.style)) {
    details.style = `Style must be one of: ${Object.keys(STYLES).join(", ")}.`;
  }
  if (body.aspect !== undefined && !Object.hasOwn(ASPECTS, body.aspect)) {
    details.aspect = `Aspect must be one of: ${Object.keys(ASPECTS).join(", ")}.`;
  }
  if (body.provider !== undefined && !PROVIDERS.includes(body.provider)) {
    details.provider = `Provider must be one of: ${PROVIDERS.join(", ")}.`;
  }
  if (
    body.seed !== undefined &&
    (!Number.isInteger(body.seed) || body.seed < 0 || body.seed > 4294967295)
  ) {
    details.seed = "Seed must be an integer from 0 to 4,294,967,295.";
  }
  return details;
}

function validateEnhanceRequest(body) {
  if (!isObject(body)) return { body: "Request body must be a JSON object." };
  if (typeof body.prompt !== "string" || body.prompt.trim().length < 3 || body.prompt.length > 1000) {
    return { prompt: "Prompt must contain 3–1,000 characters." };
  }
  return {};
}

function validateCaptionRequest(body) {
  if (!isObject(body)) return { body: "Request body must be a JSON object." };
  const details = {};
  if (typeof body.image !== "string" || body.image.length === 0) {
    details.image = "Image must be a base64 data URL.";
  }
  if (!IMAGE_MIME_TYPES.includes(body.mimeType)) {
    details.mimeType = `mimeType must be one of: ${IMAGE_MIME_TYPES.join(", ")}.`;
  }
  if (!details.image && !details.mimeType) {
    const match = body.image.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/]+={0,2})$/);
    if (!match || match[1] !== body.mimeType) {
      details.image = "Image must be a valid base64 data URL matching mimeType.";
    } else {
      const bytes = Buffer.from(match[2], "base64");
      if (bytes.length > MAX_IMAGE_BYTES) details.image = "Image must be 7 MB or smaller.";
      else if (!bytes.length) details.image = "Image data cannot be empty.";
    }
  }
  return details;
}

function escapeXml(value) {
  return value.replace(/[<>&"']/g, (character) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    '"': "&quot;",
    "'": "&apos;"
  })[character]);
}

function buildDemoImage(prompt, aspect, seed) {
  const { width, height } = ASPECTS[aspect];
  const title = escapeXml(prompt.trim().slice(0, 76));
  const subtitle = escapeXml(`A local demo image · seed ${seed}`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f8c7a6"/><stop offset=".48" stop-color="#c493df"/><stop offset="1" stop-color="#465b91"/></linearGradient><radialGradient id="glow"><stop stop-color="#fff5c8" stop-opacity=".95"/><stop offset="1" stop-color="#fff5c8" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#bg)"/><circle cx="${Math.round(width * 0.72)}" cy="${Math.round(height * 0.31)}" r="${Math.round(Math.min(width, height) * 0.34)}" fill="url(#glow)"/><path d="M0 ${Math.round(height * 0.72)} Q${Math.round(width * 0.24)} ${Math.round(height * 0.53)} ${Math.round(width * 0.49)} ${Math.round(height * 0.74)} T${width} ${Math.round(height * 0.66)} V${height} H0Z" fill="#17283c" fill-opacity=".72"/><path d="M0 ${Math.round(height * 0.83)} Q${Math.round(width * 0.37)} ${Math.round(height * 0.68)} ${Math.round(width * 0.64)} ${Math.round(height * 0.86)} T${width} ${Math.round(height * 0.77)} V${height} H0Z" fill="#17283c" fill-opacity=".48"/><text x="8%" y="14%" fill="#fff" font-family="Arial,sans-serif" font-size="${Math.round(width * 0.024)}" letter-spacing="5">IMAGE STUDIO · DEMO</text><text x="8%" y="84%" fill="#fff" font-family="Arial,sans-serif" font-size="${Math.round(width * 0.038)}" font-weight="700">${title}</text><text x="8%" y="89%" fill="#fff" fill-opacity=".8" font-family="Arial,sans-serif" font-size="${Math.round(width * 0.016)}">${subtitle}</text></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

function buildPollinationsUrl(prompt, aspect, seed) {
  const { width, height } = ASPECTS[aspect];
  const url = new URL(`https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`);
  url.searchParams.set("width", String(width));
  url.searchParams.set("height", String(height));
  url.searchParams.set("seed", String(seed));
  url.searchParams.set("nologo", "true");
  return url.toString();
}

function buildEnhancedPrompt(prompt) {
  const cleanedPrompt = prompt.trim().replace(/[.!?]+$/, "");
  const subject = cleanedPrompt.length > 700 ? `${cleanedPrompt.slice(0, 697).trimEnd()}…` : cleanedPrompt;
  return `Create a detailed image of ${subject}. Setting: a fitting environment with depth and context. Lighting: soft, directional light with natural shadows. Lens: 50mm, crisp focal point, subtle depth of field. Mood: evocative, polished, and cohesive.`;
}

async function readProviderError(response, name) {
  let message = "";
  try {
    const body = await response.json();
    message = body.error?.message || body.error;
  } catch {
    message = "";
  }
  return new ApiError(
    typeof message === "string" && message
      ? `${name} error: ${message}`
      : `${name} returned HTTP ${response.status}. Check the provider configuration and try again.`
  );
}

async function generateOpenAi(prompt, aspect) {
  if (!process.env.OPENAI_API_KEY) {
    throw new ApiError("OpenAI is selected but OPENAI_API_KEY is not configured.", 503);
  }
  let response;
  try {
    response = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "dall-e-3",
        prompt,
        n: 1,
        size: ASPECTS[aspect].openai,
        response_format: "b64_json"
      }),
      signal: AbortSignal.timeout(60000)
    });
  } catch (error) {
    throw new ApiError(error.name === "TimeoutError"
      ? "OpenAI image generation timed out. Please try again."
      : "Unable to reach OpenAI. Check your network connection and try again.", error.name === "TimeoutError" ? 504 : 502);
  }
  if (!response.ok) throw await readProviderError(response, "OpenAI");
  let result;
  try {
    result = await response.json();
  } catch {
    throw new ApiError("OpenAI returned an unreadable image response.");
  }
  const image = result.data?.[0]?.b64_json;
  if (typeof image !== "string" || !image) {
    throw new ApiError("OpenAI returned no image data.");
  }
  return `data:image/png;base64,${image}`;
}

async function generateImage({ prompt, style = "photoreal", aspect = "square", provider = "pollinations", seed }) {
  const actualSeed = seed ?? crypto.randomInt(0, 4294967296);
  const fullPrompt = `${prompt.trim()}, ${STYLES[style]}`;
  let url;
  if (provider === "demo") {
    url = buildDemoImage(prompt, aspect, actualSeed);
  } else if (provider === "openai") {
    url = await generateOpenAi(fullPrompt, aspect);
  } else {
    url = buildPollinationsUrl(fullPrompt, aspect, actualSeed);
  }
  return { url, seed: actualSeed, provider, demo: provider === "demo" };
}

async function enhancePrompt(prompt) {
  return buildEnhancedPrompt(prompt);
}

async function captionImage({ image, mimeType }) {
  if (!process.env.GEMINI_API_KEY) {
    throw new ApiError("Image captioning is unavailable because GEMINI_API_KEY is not configured.", 503);
  }
  const base64 = image.slice(image.indexOf(",") + 1);
  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          parts: [
            { inline_data: { mime_type: mimeType, data: base64 } },
            { text: "Write one accurate, concise caption describing the visible image. Mention the main subject and notable setting or details. Do not guess identities or facts not visible." }
          ]
        }],
        generationConfig: { maxOutputTokens: 180, temperature: 0.35 }
      }),
      signal: AbortSignal.timeout(30000)
    });
  } catch (error) {
    throw new ApiError(error.name === "TimeoutError"
      ? "Gemini captioning timed out. Please try again."
      : "Unable to reach Gemini. Check your network connection and try again.", error.name === "TimeoutError" ? 504 : 502);
  }
  if (!response.ok) throw await readProviderError(response, "Gemini");
  let result;
  try {
    result = await response.json();
  } catch {
    throw new ApiError("Gemini returned an unreadable caption response.");
  }
  const caption = result.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("").trim();
  if (!caption) throw new ApiError("Gemini returned an empty caption.");
  return caption;
}

module.exports = {
  ApiError,
  ASPECTS,
  IMAGE_MIME_TYPES,
  PROVIDERS,
  STYLES,
  buildDemoImage,
  buildEnhancedPrompt,
  buildPollinationsUrl,
  captionImage,
  enhancePrompt,
  generateImage,
  validateCaptionRequest,
  validateEnhanceRequest,
  validateGenerateRequest
};
