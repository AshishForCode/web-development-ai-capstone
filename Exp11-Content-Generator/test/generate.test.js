const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const app = require("../server");
const { LENGTH_GUIDES, buildDemoContent, createPrompt, validateRequest } = require("../src/generator");

const originalKey = process.env.OPENAI_API_KEY;
const originalModel = process.env.OPENAI_MODEL;
const originalFetch = global.fetch;
let server;
let baseUrl;

before(async () => {
  delete process.env.OPENAI_API_KEY;
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  global.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.OPENAI_API_KEY;
  else process.env.OPENAI_API_KEY = originalKey;
  if (originalModel === undefined) delete process.env.OPENAI_MODEL;
  else process.env.OPENAI_MODEL = originalModel;
});

async function post(body) {
  return originalFetch(`${baseUrl}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

test("demo generates the required layout for each content type", async () => {
  const base = { topic: "Building a sustainable morning routine", tone: "friendly", length: "medium" };
  const blog = buildDemoContent({ ...base, type: "blog" });
  assert.match(blog, /^# .+\n\n/);
  assert.equal((blog.match(/^## /gm) || []).length, 5);
  assert.match(blog, /Ready to begin/);
  assert.match(buildDemoContent({ ...base, type: "email" }), /^Subject: .+\n\nHi there,/);

  const instagram = buildDemoContent({ ...base, type: "instagram" });
  assert.equal((instagram.match(/^#[^\n]+$/gm) || []).length, 10);
  assert.match(instagram, /A fresh way/);

  const xThread = buildDemoContent({ ...base, type: "x", length: "long", topic: "An unusually detailed topic ".repeat(35) });
  const tweets = xThread.split("\n");
  assert.equal(tweets.length, 6);
  assert.ok(tweets.every((tweet, index) => tweet.startsWith(`${index + 1}/ `) && tweet.length <= 280));
  assert.match(tweets.at(-1), /Your turn/);

  const linkedin = buildDemoContent({ ...base, type: "linkedin" });
  assert.equal((linkedin.match(/^- /gm) || []).length, 3);
  assert.match(linkedin, /The takeaway:/);
  assert.equal((linkedin.match(/^#[^\n]+$/gm) || []).length, 4);
});

test("API validates each required field and reports field-specific details", async () => {
  const response = await post({ type: "video", topic: "ab", tone: "sarcastic", length: "huge", keyPoints: 3 });
  const result = await response.json();
  assert.equal(response.status, 400);
  assert.deepEqual(Object.keys(result.details).sort(), ["keyPoints", "length", "tone", "topic", "type"]);

  const whitespaceTopic = validateRequest({ type: "blog", topic: "   ", tone: "friendly", length: "short" });
  assert.ok(whitespaceTopic.topic);
  assert.ok(validateRequest({
    type: "blog",
    topic: `${" ".repeat(998)}abc`,
    tone: "friendly",
    length: "short"
  }).topic);
});

test("keyless API returns demo content and length maps to token and word-count instructions", async () => {
  const config = await originalFetch(`${baseUrl}/api/generate/config`);
  assert.deepEqual(await config.json(), { demo: true, model: "local-demo" });

  const response = await post({ type: "email", topic: "A welcoming workshop", tone: "casual", length: "short" });
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.equal(result.demo, true);
  assert.match(result.text, /^Subject:/);
  assert.equal(result.maxTokens, LENGTH_GUIDES.short.maxTokens);
  assert.match(createPrompt({ type: "blog", topic: "Useful writing", tone: "witty", length: "long" }), /about 250–350 words/);
  assert.match(createPrompt({ type: "blog", topic: "Useful writing", tone: "witty", length: "long" }), /clever turns of phrase/);
  const casual = buildDemoContent({ type: "blog", topic: "Useful writing", tone: "casual", length: "short" });
  const witty = buildDemoContent({ type: "blog", topic: "Useful writing", tone: "witty", length: "short" });
  assert.match(casual, /No need to overthink it/);
  assert.match(witty, /dramatic montage/);
});

test("OpenAI receives the selected max token budget and keys are not returned", async () => {
  process.env.OPENAI_API_KEY = "server-only-test-key";
  global.fetch = async (url, options) => {
    assert.equal(url, "https://api.openai.com/v1/chat/completions");
    assert.equal(options.headers.Authorization, "Bearer server-only-test-key");
    const request = JSON.parse(options.body);
    assert.equal(request.max_tokens, LENGTH_GUIDES.long.maxTokens);
    assert.match(request.messages[0].content, /about 250–350 words/);
    return new Response(JSON.stringify({ choices: [{ message: { content: "# A generated draft" } }] }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  };
  const response = await post({ type: "blog", topic: "Useful writing", tone: "professional", length: "long" });
  const result = await response.json();
  assert.equal(result.provider, "openai");
  assert.equal(result.maxTokens, LENGTH_GUIDES.long.maxTokens);
  assert.equal(JSON.stringify(result).includes("server-only-test-key"), false);
});
