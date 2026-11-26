const test = require("node:test");
const assert = require("node:assert/strict");
const app = require("../server");
const {
  ASPECTS,
  STYLES,
  buildDemoImage,
  buildEnhancedPrompt,
  generateImage,
  validateCaptionRequest,
  validateGenerateRequest
} = require("../src/image");

async function withServer(run) {
  const server = app.listen(0);
  try {
    await new Promise((resolve) => server.once("listening", resolve));
    const address = server.address();
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test("generation validation accepts supported options and rejects invalid seed/provider", () => {
  assert.deepEqual(validateGenerateRequest({
    prompt: "A quiet garden",
    style: "watercolor",
    aspect: "portrait",
    provider: "demo",
    seed: 42
  }), {});
  assert.ok(validateGenerateRequest({ prompt: "ok", provider: "unknown", seed: -1 }).provider);
  assert.ok(validateGenerateRequest({ prompt: "ok", provider: "unknown", seed: -1 }).seed);
  assert.equal(Object.keys(STYLES).length, 6);
  assert.deepEqual([ASPECTS.square.width, ASPECTS.portrait.height, ASPECTS.landscape.width], [1024, 1152, 1152]);
});

test("Pollinations generation includes style suffix, aspect dimensions, and reproducible seed", async () => {
  const result = await generateImage({
    prompt: "A red fox",
    style: "photoreal",
    aspect: "landscape",
    provider: "pollinations",
    seed: 7301
  });
  const url = new URL(result.url);
  assert.equal(url.hostname, "image.pollinations.ai");
  assert.equal(url.searchParams.get("width"), "1152");
  assert.equal(url.searchParams.get("height"), "768");
  assert.equal(url.searchParams.get("seed"), "7301");
  assert.match(decodeURIComponent(url.pathname), /A red fox, photorealistic, 8k, sharp focus, natural lighting/);
});

test("demo image is a local SVG data URL with requested dimensions and escaped prompt", () => {
  const dataUrl = buildDemoImage('<fox & stars>', "portrait", 9);
  const svg = Buffer.from(dataUrl.split(",")[1], "base64").toString();
  assert.match(dataUrl, /^data:image\/svg\+xml;base64,/);
  assert.match(svg, /width="768" height="1152"/);
  assert.match(svg, /&lt;fox &amp; stars&gt;/);
});

test("enhanced prompt adds subject, setting, lighting, lens, and mood in a paragraph", () => {
  const prompt = buildEnhancedPrompt("A fox in a garden");
  assert.equal(prompt.split(/\n/).length, 1);
  for (const word of ["fox", "Setting:", "Lighting:", "Lens:", "Mood:"]) {
    assert.ok(prompt.includes(word));
  }
  assert.ok(buildEnhancedPrompt("A".repeat(1000)).length <= 1000);
});

test("caption validation requires a matching image data URL and MIME type", () => {
  const validImage = `data:image/png;base64,${Buffer.from("image bytes").toString("base64")}`;
  assert.deepEqual(validateCaptionRequest({ image: validImage, mimeType: "image/png" }), {});
  assert.ok(validateCaptionRequest({ image: validImage, mimeType: "image/jpeg" }).image);
  assert.ok(validateCaptionRequest({ image: "https://example.com/image.png", mimeType: "image/png" }).image);
});

test("generate endpoint returns demo image response with seed and provider metadata", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/image/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "A tiny red house", style: "3d", aspect: "square", provider: "demo", seed: 88 })
    });
    const result = await response.json();
    assert.equal(response.status, 200);
    assert.equal(result.seed, 88);
    assert.equal(result.provider, "demo");
    assert.equal(result.demo, true);
    assert.match(result.url, /^data:image\/svg\+xml;base64,/);
  });
});

test("API rejects invalid generation requests and reports caption availability", async () => {
  await withServer(async (baseUrl) => {
    const invalid = await fetch(`${baseUrl}/api/image/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "x", style: "unlisted" })
    });
    assert.equal(invalid.status, 400);
    const details = await invalid.json();
    assert.ok(details.details.prompt);
    assert.ok(details.details.style);

    const config = await fetch(`${baseUrl}/api/image/config`);
    assert.equal(config.status, 200);
    assert.equal(typeof (await config.json()).captionEnabled, "boolean");

    const enhanced = await fetch(`${baseUrl}/api/image/enhance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "A fox in a garden" })
    });
    const enhancement = await enhanced.json();
    assert.equal(enhanced.status, 200);
    assert.match(enhancement.prompt, /Setting:.*Lighting:.*Lens:.*Mood:/);
  });
});
