const modes = {
  freeform: "Freeform",
  summarize: "Summarize",
  rewrite: "Rewrite",
  brainstorm: "Brainstorm",
  explain: "Explain"
};
const promptInput = document.querySelector("#prompt");
const countLabel = document.querySelector("#character-count");
const tokenSlider = document.querySelector("#token-slider");
const tokenValue = document.querySelector("#token-value");
const resultContent = document.querySelector("#result-content");
const errorMessage = document.querySelector("#error-message");
const generateButton = document.querySelector("#generate-button");
const buttonLabel = document.querySelector("#button-label");
const copyButton = document.querySelector("#copy-button");
const historyList = document.querySelector("#history-list");
const history = [];
let selectedMode = "freeform";
let latestText = "";

function updatePromptCount() {
  countLabel.textContent = `${promptInput.value.length.toLocaleString()} / 4,000`;
  countLabel.classList.toggle("over-limit", promptInput.value.length > 4000);
}

function updateTokenLabel() {
  tokenValue.textContent = `${tokenSlider.value} tokens`;
}

function setLoading(loading) {
  generateButton.disabled = loading;
  buttonLabel.textContent = loading ? "Creating your draft…" : "Generate text";
  generateButton.classList.toggle("loading", loading);
}

function showResult(text, mode, provider, demo) {
  latestText = text;
  resultContent.replaceChildren();
  const output = document.createElement("pre");
  output.className = "generated-text";
  output.textContent = text;
  resultContent.append(output);
  document.querySelector("#result-caption").textContent =
    `${modes[mode]} · ${provider === "openai" ? "OpenAI" : provider === "gemini" ? "Gemini" : "Local demo"}${demo ? " · deterministic preview" : ""}`;
  document.querySelector("#result-heading").textContent = "Your result";
  copyButton.disabled = false;
}

function addHistory(item) {
  history.unshift(item);
  if (history.length > 6) history.pop();
  historyList.replaceChildren();
  history.forEach((entry, index) => {
    const button = document.createElement("button");
    button.className = "history-item";
    button.type = "button";
    button.setAttribute("aria-label", `View draft ${index + 1}: ${entry.prompt}`);
    const mode = document.createElement("span");
    mode.className = "history-mode";
    mode.textContent = modes[entry.mode];
    const text = document.createElement("span");
    text.className = "history-prompt";
    text.textContent = entry.prompt;
    const arrow = document.createElement("span");
    arrow.className = "history-arrow";
    arrow.textContent = "↗";
    button.append(mode, text, arrow);
    button.addEventListener("click", () => {
      promptInput.value = entry.prompt;
      updatePromptCount();
      document.querySelector(`[data-mode="${entry.mode}"]`).click();
      showResult(entry.text, entry.mode, entry.provider, entry.demo);
    });
    historyList.append(button);
  });
}

document.querySelectorAll(".mode-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    selectedMode = tab.dataset.mode;
    document.querySelectorAll(".mode-tab").forEach((item) => {
      const selected = item === tab;
      item.classList.toggle("selected", selected);
      item.setAttribute("aria-selected", String(selected));
    });
  });
});

promptInput.addEventListener("input", updatePromptCount);
tokenSlider.addEventListener("input", updateTokenLabel);

document.querySelector("#generate-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  errorMessage.hidden = true;
  const prompt = promptInput.value.trim();
  if (prompt.length < 4 || prompt.length > 4000) {
    errorMessage.textContent = "Please enter a prompt between 4 and 4,000 characters.";
    errorMessage.hidden = false;
    promptInput.focus();
    return;
  }

  setLoading(true);
  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, mode: selectedMode, maxTokens: Number(tokenSlider.value) })
    });
    const result = await response.json();
    if (!response.ok) {
      const details = result.details ? Object.values(result.details).join(" ") : "";
      throw new Error(details || result.error || "Text generation failed. Please try again.");
    }
    showResult(result.text, result.mode, result.provider, result.demo);
    addHistory({ prompt, ...result });
  } catch (error) {
    errorMessage.textContent = error.message || "Unable to generate text. Please try again.";
    errorMessage.hidden = false;
  } finally {
    setLoading(false);
  }
});

copyButton.addEventListener("click", async () => {
  if (!latestText) return;
  try {
    await navigator.clipboard.writeText(latestText);
    copyButton.innerHTML = '<span aria-hidden="true">✓</span> Copied';
    window.setTimeout(() => {
      copyButton.innerHTML = '<span aria-hidden="true">▢</span> Copy';
    }, 1400);
  } catch {
    errorMessage.textContent = "Could not copy the result. Select and copy the text instead.";
    errorMessage.hidden = false;
  }
});

async function loadProviderConfig() {
  const label = document.querySelector("#provider-name");
  const pill = document.querySelector("#provider-pill");
  try {
    const response = await fetch("/api/generate/config");
    const config = await response.json();
    if (!response.ok) throw new Error(config.error || "Could not load provider configuration.");
    label.textContent = config.demo ? "Demo mode" : config.provider === "openai" ? "OpenAI" : "Gemini";
    pill.classList.toggle("demo", config.demo);
    pill.title = config.demo ? "No API key found; local demo responses are active." : `${config.model} is active.`;
  } catch (error) {
    label.textContent = "Provider unavailable";
    pill.title = error.message;
  }
}

updatePromptCount();
updateTokenLabel();
loadProviderConfig();
