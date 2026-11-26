const messages = document.querySelector("#messages");
const chatForm = document.querySelector("#chat-form");
const messageInput = document.querySelector("#message-input");
const sendButton = document.querySelector("#send-button");
const resetButton = document.querySelector("#reset-chat");
const suggestions = document.querySelector("#suggestions");
const demoNotice = document.querySelector("#demo-notice");
const providerBadge = document.querySelector("#provider-badge");
const sessionStorageKey = "medha-ai-session";

let sessionId = localStorage.getItem(sessionStorageKey);
let busy = false;
let assistantName = "Medha AI";
let collegeName = "RGUKT RK Valley";
let contactEmail = "admissions@example.com";

function scrollToLatest() {
  messages.scrollTop = messages.scrollHeight;
}

function appendMessage(text, role, options = {}) {
  const line = document.createElement("div");
  line.className = `message-line ${role}`;

  const avatar = document.createElement("span");
  avatar.className = `message-avatar ${role === "user" ? "user" : ""}`;
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = role === "user" ? "U" : "✦";

  const content = document.createElement("div");
  content.className = `message-content ${options.welcome ? "welcome-message" : ""}`;
  content.textContent = text;

  if (options.welcome) {
    content.textContent = "";
    const intro = document.createElement("p");
    intro.textContent = `Hello! I'm ${assistantName}, your virtual helpdesk assistant for ${collegeName}.`;
    const helpText = document.createElement("p");
    helpText.textContent = "I can help you with:";
    const list = document.createElement("ul");
    [
      ["Admissions", "applications and general guidance"],
      ["Courses", "programs and academic information"],
      ["Fees", "payment and scholarship guidance"],
      ["Hostels & facilities", "campus services and student support"],
      ["Placements & contact", "career support and reaching the right office"]
    ].forEach(([topic, detail]) => {
      const item = document.createElement("li");
      const label = document.createElement("strong");
      label.textContent = `${topic} — `;
      item.append(label, document.createTextNode(detail));
      list.append(item);
    });
    const closing = document.createElement("p");
    closing.textContent = "How can I assist you today?";
    content.append(intro, helpText, list, closing);
  }

  if (options.copyable) {
    const copyButton = document.createElement("button");
    copyButton.className = "copy-response";
    copyButton.type = "button";
    copyButton.textContent = "▢  Copy response";
    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(text);
        copyButton.textContent = "✓  Copied";
      } catch {
        copyButton.textContent = "Copy unavailable";
      }
    });
    content.append(copyButton);
  }

  if (role === "user") {
    line.append(content, avatar);
  } else {
    line.append(avatar, content);
  }
  messages.append(line);
  scrollToLatest();
  return line;
}

function appendTypingIndicator() {
  const line = document.createElement("div");
  line.className = "message-line assistant typing";
  line.setAttribute("aria-label", `${assistantName} is typing`);
  const avatar = document.createElement("span");
  avatar.className = "message-avatar";
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = "✦";
  const bubble = document.createElement("div");
  bubble.className = "message-content";
  bubble.innerHTML = '<span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>';
  line.append(avatar, bubble);
  messages.append(line);
  scrollToLatest();
  return line;
}

function setBusy(value) {
  busy = value;
  messageInput.disabled = value;
  sendButton.disabled = value || !messageInput.value.trim();
  resetButton.disabled = value;
  suggestions.querySelectorAll("button").forEach((button) => {
    button.disabled = value;
  });
}

async function sendMessage(rawMessage) {
  const message = rawMessage.trim();
  if (!message || busy) return;

  appendMessage(message, "user");
  messageInput.value = "";
  messageInput.style.height = "auto";
  setBusy(true);
  const typing = appendTypingIndicator();

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, ...(sessionId ? { sessionId } : {}) })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "The helpdesk is unavailable right now.");

    sessionId = result.sessionId;
    localStorage.setItem(sessionStorageKey, sessionId);
    typing.remove();
    appendMessage(result.reply, "assistant", { copyable: true });
  } catch (error) {
    typing.remove();
    appendMessage(`${error.message} Please try again or email ${contactEmail}.`, "assistant");
  } finally {
    setBusy(false);
    messageInput.focus();
  }
}

function showWelcome() {
  messages.replaceChildren();
  appendMessage("", "assistant", { welcome: true });
}

async function resetConversation() {
  if (busy) return;
  if (sessionId) {
    resetButton.disabled = true;
    try {
      const response = await fetch(`/api/chat/${encodeURIComponent(sessionId)}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not clear this conversation.");
    } catch (error) {
      appendMessage(`${error.message} Please try again.`, "assistant");
      resetButton.disabled = false;
      return;
    }
  }

  sessionId = null;
  localStorage.removeItem(sessionStorageKey);
  showWelcome();
  resetButton.disabled = false;
  messageInput.focus();
}

async function loadConfig() {
  try {
    const response = await fetch("/api/chat/config");
    if (!response.ok) throw new Error("Could not load chatbot settings.");
    const config = await response.json();
    assistantName = config.assistantName;
    collegeName = config.collegeName;
    contactEmail = config.contactEmail;
    demoNotice.hidden = !config.demo;
    providerBadge.textContent = config.demo ? "DEMO" : String(config.provider).toUpperCase();
    providerBadge.classList.toggle("live", !config.demo);
    document.title = `Chat | ${assistantName}`;
    document.querySelector("#brand-name").textContent = assistantName;
    document.querySelector("#brand-college").textContent = collegeName;
    document.querySelector("#mobile-assistant-name").textContent = assistantName;
    document.querySelector("#panel-assistant-name").textContent = assistantName;
    document.querySelector('meta[name="description"]').content = `Ask ${assistantName}, your ${collegeName} virtual campus helpdesk.`;
    showWelcome();
  } catch {
    demoNotice.hidden = false;
    demoNotice.textContent = "The chatbot server is not available. Start the server and refresh to continue.";
    providerBadge.textContent = "OFFLINE";
    providerBadge.classList.remove("live");
    showWelcome();
  }
}

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(messageInput.value);
});

messageInput.addEventListener("input", () => {
  messageInput.style.height = "auto";
  messageInput.style.height = `${Math.min(messageInput.scrollHeight, 120)}px`;
  sendButton.disabled = busy || !messageInput.value.trim();
});

messageInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    chatForm.requestSubmit();
  }
});

suggestions.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-prompt]");
  if (button) sendMessage(button.dataset.prompt);
});

resetButton.addEventListener("click", resetConversation);
showWelcome();
loadConfig();
