const typeNames = {
  blog: "Blog post",
  email: "Email",
  instagram: "Instagram",
  x: "X thread",
  linkedin: "LinkedIn"
};
const topicInput = document.querySelector("#topic");
const keyPointsInput = document.querySelector("#key-points");
const generateButton = document.querySelector("#generate-button");
const errorMessage = document.querySelector("#error-message");
const resultContent = document.querySelector("#result-content");
const historyList = document.querySelector("#history-list");
const actions = ["copy-button", "download-md", "download-txt"].map((id) => document.getElementById(id));
let selectedType = "blog";
let latestText = "";
let history = [];

try {
  history = JSON.parse(sessionStorage.getItem("draftly-history") || "[]");
  if (!Array.isArray(history)) history = [];
} catch {
  history = [];
}

function updateTopicCount() {
  document.querySelector("#topic-count").textContent = `${topicInput.value.length.toLocaleString()} / 1,000`;
}

function setLoading(loading) {
  generateButton.disabled = loading;
  generateButton.classList.toggle("loading", loading);
  document.querySelector("#button-label").textContent = loading ? "Creating your draft…" : "Generate content";
}

function renderResult(item) {
  latestText = item.text;
  const output = document.createElement("pre");
  output.className = "generated-text";
  output.textContent = item.text;
  resultContent.replaceChildren(output);
  document.querySelector("#result-heading").textContent = `${typeNames[item.type]} draft`;
  document.querySelector("#char-count").textContent = `${item.text.length.toLocaleString()} characters`;
  document.querySelector("#result-provider").textContent = item.demo ? "Local demo · no API key needed" : `Generated with ${item.model}`;
  actions.forEach((button) => { button.disabled = false; });
}

function renderHistory() {
  historyList.replaceChildren();
  if (!history.length) {
    const empty = document.createElement("div");
    empty.className = "history-empty";
    empty.innerHTML = "<span>✧</span><p>Your next idea is waiting.</p><small>Generated content will appear here.</small>";
    historyList.append(empty);
    return;
  }

  history.forEach((entry, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "history-item";
    button.setAttribute("aria-label", `Restore ${typeNames[entry.type]}: ${entry.topic}`);
    const type = document.createElement("span");
    type.className = "history-type";
    type.textContent = typeNames[entry.type];
    const topic = document.createElement("span");
    topic.className = "history-topic";
    topic.textContent = entry.topic;
    const arrow = document.createElement("span");
    arrow.className = "history-arrow";
    arrow.textContent = "↗";
    button.append(type, topic, arrow);
    button.addEventListener("click", () => {
      topicInput.value = entry.topic;
      keyPointsInput.value = entry.keyPoints || "";
      document.querySelector("#tone").value = entry.tone;
      document.querySelector("#length").value = entry.length;
      selectType(entry.type);
      updateTopicCount();
      renderResult(entry);
      errorMessage.hidden = true;
    });
    historyList.append(button);
  });
}

function saveHistory(item) {
  history = [item, ...history.filter((entry) => entry.id !== item.id)].slice(0, 8);
  try {
    sessionStorage.setItem("draftly-history", JSON.stringify(history));
  } catch {
    // History remains available in memory when browser storage is unavailable.
  }
  renderHistory();
}

function selectType(type) {
  selectedType = type;
  document.querySelectorAll(".type-card").forEach((card) => {
    const selected = card.dataset.type === type;
    card.classList.toggle("active", selected);
    card.setAttribute("aria-pressed", String(selected));
  });
}

document.querySelectorAll(".type-card").forEach((card) => {
  card.addEventListener("click", () => selectType(card.dataset.type));
});

document.querySelectorAll(".example-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    topicInput.value = chip.dataset.topic;
    updateTopicCount();
    topicInput.focus();
  });
});

topicInput.addEventListener("input", updateTopicCount);

document.querySelector("#generate-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  errorMessage.hidden = true;
  const payload = {
    type: selectedType,
    topic: topicInput.value.trim(),
    tone: document.querySelector("#tone").value,
    length: document.querySelector("#length").value,
    keyPoints: keyPointsInput.value.trim()
  };
  if (payload.topic.length < 3 || payload.topic.length > 1000) {
    errorMessage.textContent = "Please enter a topic between 3 and 1,000 characters.";
    errorMessage.hidden = false;
    topicInput.focus();
    return;
  }

  setLoading(true);
  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) {
      const details = result.details ? Object.values(result.details).join(" ") : "";
      throw new Error(details || result.error || "Content generation failed. Please try again.");
    }
    const item = { ...payload, ...result, id: `${Date.now()}-${Math.random()}` };
    renderResult(item);
    saveHistory(item);
  } catch (error) {
    errorMessage.textContent = error.message || "Unable to generate content. Please try again.";
    errorMessage.hidden = false;
  } finally {
    setLoading(false);
  }
});

document.querySelector("#copy-button").addEventListener("click", async (event) => {
  if (!latestText) return;
  try {
    await navigator.clipboard.writeText(latestText);
    event.currentTarget.innerHTML = "<span aria-hidden=\"true\">✓</span> Copied";
    window.setTimeout(() => { event.currentTarget.innerHTML = "<span aria-hidden=\"true\">▢</span> Copy"; }, 1400);
  } catch {
    errorMessage.textContent = "Could not copy the result. Select and copy the text instead.";
    errorMessage.hidden = false;
  }
});

function downloadResult(extension) {
  if (!latestText) return;
  const blob = new Blob([latestText], { type: extension === "md" ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `draftly-${selectedType}.${extension}`;
  anchor.click();
  URL.revokeObjectURL(url);
}

document.querySelector("#download-md").addEventListener("click", () => downloadResult("md"));
document.querySelector("#download-txt").addEventListener("click", () => downloadResult("txt"));

async function loadMode() {
  const badge = document.querySelector("#mode-badge");
  try {
    const response = await fetch("/api/generate/config");
    const config = await response.json();
    if (!response.ok) throw new Error(config.error || "Could not load configuration.");
    badge.textContent = config.demo ? "Demo mode" : "AI connected";
    badge.classList.toggle("demo", config.demo);
    badge.title = config.demo ? "No API key found; local generation is ready." : `${config.model} is active.`;
    document.querySelector("#result-provider").textContent = config.demo ? "Local demo · no API key needed" : "Ready to create with AI";
  } catch (error) {
    badge.textContent = "Mode unavailable";
    badge.title = error.message;
  }
}

updateTopicCount();
renderHistory();
loadMode();
