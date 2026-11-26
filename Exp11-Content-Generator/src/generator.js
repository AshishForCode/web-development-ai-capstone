const TYPES = ["blog", "email", "instagram", "x", "linkedin"];
const TONES = ["professional", "casual", "friendly", "witty", "persuasive"];
const LENGTHS = ["short", "medium", "long"];

const LENGTH_GUIDES = {
  short: { maxTokens: 260, words: "about 80–120 words" },
  medium: { maxTokens: 560, words: "about 150–220 words" },
  long: { maxTokens: 980, words: "about 250–350 words" }
};

const FORMAT_GUIDES = {
  blog: "Return Markdown with one SEO-focused # title, an engaging introduction, 3–5 ## sections with short paragraphs, and a closing call to action.",
  email: 'Start with a "Subject:" line, then a suitable greeting, 2–4 short paragraphs or concise bullets, and a warm sign-off.',
  instagram: "Start with a scroll-stopping first line, follow with an engaging body, then include 8–12 relevant hashtags, each on its own line.",
  x: "Write a numbered thread with 4–8 tweets, one per line using 1/, 2/, and so on. The first tweet must hook the reader; the final tweet must include a call to action. Keep every tweet at 280 characters or fewer.",
  linkedin: "Open with a strong hook, include 3–5 useful insight bullets, finish with a clear takeaway, and add 3–5 relevant hashtags."
};

const TONE_GUIDES = {
  professional: "Use precise, composed wording and complete sentences with a measured rhythm.",
  casual: "Use relaxed, conversational wording, contractions, and varied sentence lengths.",
  friendly: "Sound warm and welcoming, address the reader naturally, and use an encouraging rhythm.",
  witty: "Use light, clever turns of phrase and brisk pacing without sacrificing clarity or becoming snarky.",
  persuasive: "Build a clear case with benefit-led language, concrete reasons, and a confident but honest cadence."
};

function validateRequest(body) {
  const details = {};
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { body: "Request body must be a JSON object." };
  }
  if (!TYPES.includes(body.type)) {
    details.type = `Type must be one of: ${TYPES.join(", ")}.`;
  }
  if (typeof body.topic !== "string" || body.topic.trim().length < 3 || body.topic.length > 1000) {
    details.topic = "Topic must contain 3–1000 characters.";
  }
  if (!TONES.includes(body.tone)) {
    details.tone = `Tone must be one of: ${TONES.join(", ")}.`;
  }
  if (!LENGTHS.includes(body.length)) {
    details.length = `Length must be one of: ${LENGTHS.join(", ")}.`;
  }
  if (body.keyPoints !== undefined && typeof body.keyPoints !== "string") {
    details.keyPoints = "Key points must be text.";
  }
  return details;
}

function compact(text, maxLength) {
  const normalized = text.trim().replace(/\s+/g, " ");
  if (normalized.length <= maxLength) return normalized;
  const truncated = normalized.slice(0, maxLength - 1);
  const lastSpace = truncated.lastIndexOf(" ");
  const readable = lastSpace > maxLength * 0.6 ? truncated.slice(0, lastSpace) : truncated;
  return `${readable.trimEnd()}…`;
}

function makeHashtags(topic, count) {
  const topicTag = topic
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .trim()
    .split(/\s+/)
    .slice(0, 3)
    .join("");
  const tags = [topicTag || "Ideas", "ContentCreation", "CreativeWork", "DigitalIdeas", "LearnAndGrow", "ThoughtfulDesign", "BetterTogether", "DailyInspiration", "FreshPerspective", "MakeItHappen", "BuildInPublic"];
  return [...new Set(tags)].slice(0, count).map((tag) => `#${tag}`);
}

function buildDemoContent({ type, topic, tone, length, keyPoints = "" }) {
  const subject = compact(topic, 90);
  const point = compact(keyPoints, 180);
  const lengthBoost = length === "long";
  const medium = length !== "short";
  const idea = point
    ? `Keep this in view: ${point.replace(/[.!?]+$/, "")}.`
    : `Start with one clear idea about ${subject.toLowerCase()} and make it useful to the people who need it.`;
  const warmOpen = tone === "professional"
    ? "A practical perspective"
    : tone === "casual"
      ? "Here’s the simple version"
      : tone === "witty"
        ? "Let’s make this interesting"
        : tone === "persuasive"
          ? "Here’s why it matters"
          : "A little thought to get us started";
  const voice = {
    professional: {
        opening: `A measured approach to ${subject.toLowerCase()} makes progress clearer and easier to sustain.`,
        followUp: "A small, useful first step is easier to sustain than a perfect plan."
    },
    casual: {
        opening: `Here’s the thing: ${subject.toLowerCase()} doesn’t have to be complicated.`,
        followUp: "No need to overthink it. Try one small step, see what works, and adjust as you go."
    },
    friendly: {
        opening: `You can make ${subject.toLowerCase()} feel more manageable, one small step at a time.`,
        followUp: "You don’t need to have it all figured out. Each little win counts."
    },
    witty: {
        opening: `${subject} doesn’t need a grand master plan or a dramatic montage.`,
        followUp: "Skip the overengineered plan. Small wins are still wins."
    },
    persuasive: {
        opening: `A focused approach to ${subject.toLowerCase()} can turn a good intention into visible progress.`,
        followUp: "The payoff is less guesswork and progress you can build on."
    }
  }[tone];

  if (type === "blog") {
    const sections = [
      ["Start with the real need", `${warmOpen}: ${subject} works best when it solves a real need. Begin by noticing what people ask, where they get stuck, and what would make the next step easier.`],
      ["Make the first step simple", `${idea} Break the work into small actions people can try right away. Clear examples build confidence faster than big promises.`],
      ["Create room to improve", `Pay attention to what gets used and what gets ignored. A quick check-in with your audience can reveal a better next move.`],
      ["Keep the momentum", `Consistency beats a one-time burst of effort. Set a pace that feels realistic, then refine your approach as you learn.`]
    ];
    const paragraph = (text) => lengthBoost
      ? `${text} Add context that answers the obvious follow-up question, and give readers a practical detail they can put into action today.`
      : medium
        ? `${text} A small, useful first step is easier to sustain than a perfect plan.`
        : text;
    return [
      `# ${subject}: A Practical Guide`,
      `${warmOpen}: ${voice.opening}`,
      ...sections.map(([heading, text]) => `## ${heading}\n\n${paragraph(`${text} ${voice.followUp}`)}`),
      `## A useful next step\n\n${tone === "casual" ? "Pick one idea and try it this week. See what changes, then build from there." : tone === "witty" ? "Choose one idea and try it this week. No cape required; curiosity is plenty." : tone === "persuasive" ? "Choose one idea and try it this week. The insight you gain can make your next move even more effective." : "Choose one idea from this guide and try it this week. Notice what changes, then use that insight to shape your next step."}`,
      `**Ready to begin?** Pick one small action and put it on your calendar today.`
    ].join("\n\n");
  }

  if (type === "email") {
    const body = [
      `${voice.opening} I’m reaching out about ${subject.toLowerCase()} because a thoughtful next step can make things clearer for everyone involved.`,
      point ? `A key point to keep in mind is ${point.replace(/[.!?]+$/, "")}.` : `A good place to begin is with one clear goal, a realistic first step, and a quick way to learn what is working.`,
      medium ? `From there, we can build on what works and adjust the details as we learn more${lengthBoost ? ". Taking a little time to get the foundation right now can save effort later and make progress easier to maintain" : ""}.` : ""
    ].filter(Boolean);
    return [`Subject: A thoughtful next step for ${subject}`, "Hi there,", ...body, "Thanks for your time. I’d love to hear what you think.", "Warmly,\nYour name"].join("\n\n");
  }

  if (type === "instagram") {
    const hook = tone === "witty" ? `Plot twist: ${subject} doesn’t need a dramatic montage.` : tone === "casual" ? `Let’s make ${subject} feel a little less complicated.` : tone === "persuasive" ? `Here’s your sign to make ${subject} work better for you.` : tone === "professional" ? `A practical perspective on ${subject}.` : `A fresh way to think about ${subject} ✨`;
    const mainBody = `${voice.opening} ${idea} Take one small step and give yourself room to learn as you go.${medium ? ` ${voice.followUp}` : ""}${lengthBoost ? " Save this for later, share it with a friend, and come back when you’re ready for your next idea." : ""}`;
    return [hook, mainBody, ...makeHashtags(subject, lengthBoost ? 12 : 10)].join("\n\n");
  }

  if (type === "x") {
    const tweetCount = length === "short" ? 4 : length === "medium" ? 5 : 6;
    const tweetBodies = [
      `${subject}: ${voice.opening}`,
      `${idea} Useful beats perfect when you’re getting started.`,
      `Try one small change, then pay attention to what becomes easier. That’s your signal to keep going.`,
      `Build on what works. Drop what doesn’t. A little honest feedback can save a lot of guesswork.`,
      `Keep the goal clear and the next step manageable. Momentum grows when progress feels possible.`,
      `Your turn: choose one action and try it today. What would you add to this approach?`
    ];
    return tweetBodies.slice(0, tweetCount).map((text, index) => `${index + 1}/ ${compact(text, 276 - String(index + 1).length)}`).join("\n");
  }

  const bullets = [
    `Start with the need: connect ${subject} to a real challenge your audience wants to solve.`,
    `Keep the first step practical: ${point ? compact(point, 100) : "make the next action clear and easy to try"}.`,
    `Learn as you go: use feedback and small signals to refine the approach.`,
    ...(lengthBoost ? ["Make progress visible: share what changed, what you learned, and what comes next."] : [])
  ];
  return [
    `${warmOpen}: ${voice.opening} The strongest approach starts with listening.`,
    ...bullets.map((bullet) => `- ${bullet}`),
    `The takeaway: make one useful move, learn from the response, and build from there.`,
    ...makeHashtags(subject, lengthBoost ? 5 : 4)
  ].join("\n\n");
}

function createPrompt({ type, topic, tone, length, keyPoints = "" }) {
  return [
    `Create polished ${type} content about this topic: ${topic}`,
    `Tone: ${tone}. ${TONE_GUIDES[tone]}`,
    `Length: ${length}. Target ${LENGTH_GUIDES[length].words}. Keep the format-specific constraints below even when the target length conflicts with a per-post character limit.`,
    keyPoints.trim() ? `Include these key points naturally: ${keyPoints.trim()}` : "",
    FORMAT_GUIDES[type],
    "Return only the finished content. Do not add a preface, explanation, or labels outside the requested format."
  ].filter(Boolean).join("\n\n");
}

async function generateContent(input) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    return {
      text: buildDemoContent(input),
      provider: "demo",
      model: "local-demo",
      demo: true,
      type: input.type,
      maxTokens: LENGTH_GUIDES[input.length].maxTokens
    };
  }

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  let response;
  try {
    response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(30000),
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: createPrompt(input) }],
        max_tokens: LENGTH_GUIDES[input.length].maxTokens
      })
    });
  } catch (error) {
    const timeout = error.name === "TimeoutError";
    const providerError = new Error(timeout
      ? "OpenAI took too long to respond. Please try again."
      : "Unable to reach OpenAI. Check your network connection and try again.");
    providerError.status = timeout ? 504 : 502;
    throw providerError;
  }

  if (!response.ok) {
    let message = "";
    try {
      message = (await response.json()).error?.message || "";
    } catch {
      message = "";
    }
    const providerError = new Error(message
      ? `OpenAI error: ${message}`
      : `OpenAI returned HTTP ${response.status}. Check the API key and model.`);
    providerError.status = 502;
    throw providerError;
  }

  let result;
  try {
    result = await response.json();
  } catch {
    const providerError = new Error("OpenAI returned an unreadable response.");
    providerError.status = 502;
    throw providerError;
  }
  const text = result.choices?.[0]?.message?.content;
  if (typeof text !== "string" || !text.trim()) {
    const providerError = new Error("OpenAI returned an empty response.");
    providerError.status = 502;
    throw providerError;
  }
  return {
    text: text.trim(),
    provider: "openai",
    model,
    demo: false,
    type: input.type,
    maxTokens: LENGTH_GUIDES[input.length].maxTokens
  };
}

module.exports = {
  FORMAT_GUIDES,
  LENGTH_GUIDES,
  TONES,
  TYPES,
  buildDemoContent,
  createPrompt,
  generateContent,
  validateRequest
};
