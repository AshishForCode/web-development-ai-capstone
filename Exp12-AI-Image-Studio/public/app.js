const promptInput = document.querySelector("#prompt");
const generateButton = document.querySelector("#generate-button");
const generateError = document.querySelector("#generate-error");
const image = document.querySelector("#generated-image");
const stageEmpty = document.querySelector("#stage-empty");
const skeleton = document.querySelector("#image-skeleton");
const stageError = document.querySelector("#stage-error");
const imageDetails = document.querySelector("#image-details");
const galleryGrid = document.querySelector("#gallery-grid");
const captionFile = document.querySelector("#image-file");
const dropzone = document.querySelector("#dropzone");
let selectedStyle = "photoreal";
let currentImage = null;
let lastGenerateRequest = null;
let uploadedFile = null;
let uploadedDataUrl = null;
let captionEnabled = false;
let history = [];

function setActiveTab(tabName) {
  document.querySelectorAll(".tab").forEach((tab) => {
    const active = tab.dataset.tab === tabName;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  document.querySelector("#generate-panel").hidden = tabName !== "generate";
  document.querySelector("#caption-panel").hidden = tabName !== "caption";
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => setActiveTab(tab.dataset.tab));
});

document.querySelectorAll(".style-card").forEach((card) => {
  card.addEventListener("click", () => {
    selectedStyle = card.dataset.style;
    document.querySelectorAll(".style-card").forEach((option) => {
      const active = option === card;
      option.classList.toggle("active", active);
      option.setAttribute("aria-pressed", String(active));
    });
  });
});

document.querySelectorAll('input[name="aspect"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    document.querySelectorAll(".aspect-option").forEach((option) => {
      option.classList.toggle("selected", option.contains(radio) && radio.checked);
    });
  });
});

promptInput.addEventListener("input", () => {
  document.querySelector("#prompt-count").textContent = `${promptInput.value.length.toLocaleString()} / 1,000`;
});

document.querySelector("#provider").addEventListener("change", (event) => {
  const hints = {
    pollinations: "Free image generation · no key required",
    openai: "DALL·E 3 needs an API key and does not support seeded generation",
    demo: "Local SVG illustration · always available"
  };
  document.querySelector("#seed").disabled = event.target.value === "openai";
  document.querySelector("#provider-hint").textContent = hints[event.target.value];
});

if (new URLSearchParams(window.location.search).get("provider") === "demo") {
  const providerSelect = document.querySelector("#provider");
  providerSelect.value = "demo";
  providerSelect.dispatchEvent(new Event("change"));
}

function showGenerateError(message) {
  showFormError(message);
  stageEmpty.hidden = true;
  image.hidden = true;
  skeleton.hidden = true;
  stageError.hidden = false;
  document.querySelector("#stage-error-text").textContent = message;
}

function showFormError(message) {
  generateError.textContent = message;
  generateError.hidden = false;
}

function setGenerateLoading(loading) {
  generateButton.disabled = loading;
  document.querySelector("#generate-label").textContent = loading ? "Creating image…" : "Create image";
  stageEmpty.hidden = loading || Boolean(currentImage);
  image.hidden = true;
  imageDetails.hidden = true;
  skeleton.hidden = !loading;
  stageError.hidden = true;
}

function updateGallery() {
  galleryGrid.replaceChildren();
  document.querySelector("#gallery-count").textContent = `${history.length} ${history.length === 1 ? "image" : "images"}`;
  if (!history.length) {
    const empty = document.createElement("div");
    empty.className = "gallery-empty";
    empty.innerHTML = "<span>▧</span><p>Your creations will collect here.</p><small>Images from this session appear in your gallery.</small>";
    galleryGrid.append(empty);
    return;
  }
  history.forEach((entry) => {
    const card = document.createElement("article");
    card.className = "gallery-item";
    const thumbnail = document.createElement("button");
    thumbnail.type = "button";
    thumbnail.className = "gallery-thumbnail";
    thumbnail.setAttribute("aria-label", `View image: ${entry.prompt}`);
    const thumbImage = document.createElement("img");
    thumbImage.src = entry.url;
    thumbImage.alt = "";
    thumbnail.append(thumbImage);
    thumbnail.addEventListener("click", () => displayImage(entry));
    const caption = document.createElement("div");
    caption.className = "gallery-caption";
    const text = document.createElement("span");
    text.textContent = entry.prompt;
    const badge = document.createElement("small");
    badge.className = "provider-badge gallery-provider-badge";
    badge.textContent = entry.provider.toUpperCase();
    caption.append(text, badge);
    card.append(thumbnail, caption);
    galleryGrid.append(card);
  });
}

function displayImage(entry) {
  currentImage = entry;
  image.src = entry.url;
  image.alt = `Generated image: ${entry.prompt}`;
  image.hidden = false;
  stageEmpty.hidden = true;
  skeleton.hidden = true;
  stageError.hidden = true;
  imageDetails.hidden = false;
  document.querySelector("#preview-title").textContent = entry.prompt;
  document.querySelector("#provider-badge").textContent = entry.provider.toUpperCase() + (entry.demo ? " · DEMO" : "");
  document.querySelector("#seed-label").textContent = `Seed ${entry.seed}`;
  const download = document.querySelector("#download-button");
  download.href = entry.url;
  download.download = `canvas-${entry.seed}.${entry.url.startsWith("data:image/svg") ? "svg" : "png"}`;
  download.setAttribute("aria-disabled", "false");
}

image.addEventListener("error", () => {
  if (currentImage) showGenerateError("The provider image could not be loaded. Retry or choose another provider.");
});

async function generate(request = null) {
  const payload = request || {
    prompt: promptInput.value.trim(),
    style: selectedStyle,
    aspect: document.querySelector('input[name="aspect"]:checked').value,
    provider: document.querySelector("#provider").value
  };
  const seedValue = document.querySelector("#seed").value.trim();
  if (!request && seedValue !== "" && !document.querySelector("#seed").disabled) payload.seed = Number(seedValue);
  generateError.hidden = true;
  if (payload.prompt.length < 3 || payload.prompt.length > 1000) {
    showFormError("Please enter a prompt between 3 and 1,000 characters.");
    promptInput.focus();
    return;
  }
  if (payload.seed !== undefined && (!Number.isInteger(payload.seed) || payload.seed < 0 || payload.seed > 4294967295)) {
    showFormError("Seed must be a whole number between 0 and 4,294,967,295.");
    return;
  }
  lastGenerateRequest = payload;
  setGenerateLoading(true);
  try {
    const response = await fetch("/api/image/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Image generation failed.");
    const entry = { ...result, prompt: payload.prompt, style: payload.style, aspect: payload.aspect };
    history = [entry, ...history.filter((item) => item.seed !== entry.seed || item.prompt !== entry.prompt)].slice(0, 8);
    displayImage(entry);
    updateGallery();
  } catch (error) {
    showGenerateError(error.message || "Unable to generate an image. Please try again.");
  } finally {
    generateButton.disabled = false;
    document.querySelector("#generate-label").textContent = "Create image";
    skeleton.hidden = true;
  }
}

document.querySelector("#generate-form").addEventListener("submit", (event) => {
  event.preventDefault();
  generate();
});
document.querySelector("#retry-button").addEventListener("click", () => {
  if (lastGenerateRequest) generate(lastGenerateRequest);
});

document.querySelector("#enhance-button").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  const prompt = promptInput.value.trim();
  generateError.hidden = true;
  if (prompt.length < 3) {
    showFormError("Enter a prompt of at least 3 characters to enhance it.");
    promptInput.focus();
    return;
  }
  button.disabled = true;
  button.textContent = "✦ Enhancing…";
  try {
    const response = await fetch("/api/image/enhance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Prompt enhancement failed.");
    promptInput.value = result.prompt;
    document.querySelector("#prompt-count").textContent = `${result.prompt.length.toLocaleString()} / 1,000`;
  } catch (error) {
    showFormError(error.message || "Unable to enhance the prompt.");
  } finally {
    button.disabled = false;
    button.innerHTML = "<span>✦</span> Enhance prompt";
  }
});

document.querySelector("#reuse-button").addEventListener("click", () => {
  if (!currentImage) return;
  promptInput.value = currentImage.prompt;
  selectedStyle = currentImage.style || "photoreal";
  document.querySelectorAll(".style-card").forEach((card) => {
    const active = card.dataset.style === selectedStyle;
    card.classList.toggle("active", active);
    card.setAttribute("aria-pressed", String(active));
  });
  const aspect = document.querySelector(`input[name="aspect"][value="${currentImage.aspect || "square"}"]`);
  if (aspect) {
    aspect.checked = true;
    aspect.dispatchEvent(new Event("change"));
  }
  document.querySelector("#provider").value = currentImage.provider;
  document.querySelector("#seed").value = currentImage.seed;
  document.querySelector("#provider").dispatchEvent(new Event("change"));
  document.querySelector("#prompt-count").textContent = `${promptInput.value.length.toLocaleString()} / 1,000`;
  setActiveTab("generate");
  promptInput.focus();
});

document.querySelector("#download-button").addEventListener("click", async (event) => {
  if (!currentImage) return;
  event.preventDefault();
  const link = event.currentTarget;
  link.setAttribute("aria-disabled", "true");
  try {
    if (currentImage.url.startsWith("data:")) {
      const temporaryLink = document.createElement("a");
      temporaryLink.href = currentImage.url;
      temporaryLink.download = link.download;
      temporaryLink.click();
      return;
    }
    const response = await fetch(currentImage.url);
    if (!response.ok) throw new Error(`Image download returned HTTP ${response.status}.`);
    const objectUrl = URL.createObjectURL(await response.blob());
    const temporaryLink = document.createElement("a");
    temporaryLink.href = objectUrl;
    temporaryLink.download = link.download;
    temporaryLink.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  } catch (error) {
    generateError.textContent = `Unable to download the image. ${error.message}`;
    generateError.hidden = false;
  } finally {
    link.setAttribute("aria-disabled", "false");
  }
});

async function readFile(file) {
  const acceptedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (!acceptedTypes.includes(file.type)) {
    showCaptionError("Choose a PNG, JPG, WEBP or GIF image.");
    return;
  }
  if (file.size > 7 * 1024 * 1024) {
    showCaptionError("Choose an image that is 7 MB or smaller.");
    return;
  }
  uploadedFile = file;
  uploadedDataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read this image. Please try another file."));
    reader.readAsDataURL(file);
  }).catch((error) => {
    showCaptionError(error.message);
    return null;
  });
  if (!uploadedDataUrl) return;
  document.querySelector("#uploaded-image").src = uploadedDataUrl;
  document.querySelector("#uploaded-name").textContent = file.name;
  document.querySelector("#uploaded-size").textContent = `${(file.size / 1024).toFixed(0)} KB`;
  document.querySelector("#upload-preview").hidden = false;
  dropzone.hidden = true;
  document.querySelector("#caption-button").disabled = !captionEnabled;
  document.querySelector("#caption-error").hidden = true;
}

function showCaptionError(message) {
  const error = document.querySelector("#caption-error");
  error.textContent = message;
  error.hidden = false;
}

captionFile.addEventListener("change", () => {
  if (captionFile.files[0]) readFile(captionFile.files[0]);
});
document.querySelector("#remove-image").addEventListener("click", () => {
  uploadedFile = null;
  uploadedDataUrl = null;
  captionFile.value = "";
  document.querySelector("#upload-preview").hidden = true;
  dropzone.hidden = false;
  document.querySelector("#caption-button").disabled = true;
  document.querySelector("#caption-error").hidden = true;
});

dropzone.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    captionFile.click();
  }
});
["dragenter", "dragover"].forEach((eventName) => {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.add("dragging");
  });
});
["dragleave", "drop"].forEach((eventName) => {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.remove("dragging");
  });
});
dropzone.addEventListener("drop", (event) => {
  const file = event.dataTransfer.files[0];
  if (file) readFile(file);
});

document.querySelector("#caption-button").addEventListener("click", async () => {
  if (!uploadedDataUrl || !captionEnabled) return;
  const button = document.querySelector("#caption-button");
  button.disabled = true;
  document.querySelector("#caption-error").hidden = true;
  document.querySelector("#caption-label").textContent = "Reading your image…";
  document.querySelector("#caption-state").textContent = "ANALYZING";
  document.querySelector("#caption-output").innerHTML = '<div class="caption-loading"><span></span><b>Finding the right words…</b></div>';
  try {
    const response = await fetch("/api/image/caption", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: uploadedDataUrl, mimeType: uploadedFile.type })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Caption generation failed.");
    const text = document.createElement("p");
    text.className = "caption-text";
    text.textContent = result.caption;
    document.querySelector("#caption-output").replaceChildren(text);
    document.querySelector("#caption-state").textContent = "CAPTION READY";
    document.querySelector("#copy-caption").disabled = false;
    document.querySelector("#copy-caption").dataset.caption = result.caption;
  } catch (error) {
    document.querySelector("#caption-output").innerHTML = '<div class="caption-empty"><span>☁</span><p>Caption unavailable.</p><small>Try again when your connection is ready.</small></div>';
    showCaptionError(error.message || "Unable to caption this image.");
    document.querySelector("#caption-state").textContent = "ERROR";
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "text-action caption-retry";
    retry.textContent = "↻ Try caption again";
    retry.addEventListener("click", () => document.querySelector("#caption-button").click());
    document.querySelector("#caption-output").append(retry);
  } finally {
    button.disabled = !captionEnabled || !uploadedDataUrl;
    document.querySelector("#caption-label").textContent = "Generate caption";
  }
});

document.querySelector("#copy-caption").addEventListener("click", async (event) => {
  await navigator.clipboard.writeText(event.currentTarget.dataset.caption || "");
  event.currentTarget.textContent = "✓ Copied";
  setTimeout(() => { event.currentTarget.textContent = "▢ Copy caption"; }, 1500);
});

async function loadConfig() {
  try {
    const response = await fetch("/api/image/config");
    if (!response.ok) throw new Error("Could not read image studio configuration.");
    const config = await response.json();
    captionEnabled = config.captionEnabled;
    document.querySelector("#caption-tab-status").textContent = captionEnabled ? "Gemini ready" : "API key needed";
    document.querySelector("#caption-tab-status").classList.toggle("enabled", captionEnabled);
    document.querySelector("#caption-notice").hidden = captionEnabled;
    document.querySelector("#caption-button").disabled = !captionEnabled || !uploadedDataUrl;
    const openai = document.querySelector('#provider option[value="openai"]');
    openai.disabled = false;
  } catch (error) {
    document.querySelector("#caption-tab-status").textContent = "Status unavailable";
    document.querySelector("#caption-notice").textContent = error.message;
  }
}

loadConfig();
updateGallery();
