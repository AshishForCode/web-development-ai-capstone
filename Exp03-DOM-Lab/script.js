// DOM selection caches the page elements we update so handlers can reuse them.
const clockDisplays = [document.querySelector("#live-clock"), document.querySelector("#clock-display")];
const clockDate = document.querySelector("#clock-date");

// setInterval runs this update once a second, while locale APIs format the current time.
function updateClock() {
  const now = new Date();
  const time = now.toLocaleTimeString([], { hour12: false });
  clockDisplays.forEach((display) => {
    display.textContent = time;
  });
  clockDate.textContent = now.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" }).toUpperCase();
}
updateClock();
setInterval(updateClock, 1000);

// Event listeners on both theme controls call one function, keeping their state in sync.
const themeToggle = document.querySelector("#theme-toggle");
const themeTriggers = [themeToggle, ...document.querySelectorAll("[data-theme-trigger]")];
function toggleTheme() {
  const isLight = document.body.classList.toggle("light-theme");
  themeToggle.setAttribute("aria-pressed", String(isLight));
  themeToggle.setAttribute("aria-label", isLight ? "Switch to dark mode" : "Switch to light mode");
  themeToggle.querySelector(".theme-icon").textContent = isLight ? "☾" : "☼";
  themeToggle.querySelector(".theme-label").textContent = isLight ? "Dark mode" : "Light mode";
}
themeTriggers.forEach((button) => button.addEventListener("click", toggleTheme));

// A single counter state drives all three buttons and updates the page using textContent.
let counter = 0;
const counterValue = document.querySelector("#counter-value");
function renderCounter() {
  counterValue.textContent = counter;
  counterValue.setAttribute("aria-label", `Counter is ${counter}`);
}
document.querySelector("#counter-increase").addEventListener("click", () => {
  counter += 1;
  renderCounter();
});
document.querySelector("#counter-decrease").addEventListener("click", () => {
  counter -= 1;
  renderCounter();
});
document.querySelector("#counter-reset").addEventListener("click", () => {
  counter = 0;
  renderCounter();
});

// requestAnimationFrame schedules progress updates in sync with the browser's paint cycle.
const progressFill = document.querySelector("#progress-fill");
const progressValue = document.querySelector("#progress-value");
const progressTrack = document.querySelector("#progress-track");
const progressCaption = document.querySelector("#progress-caption");
const progressButton = document.querySelector("#progress-start");
let progressFrame = null;
function animateProgress(timestamp) {
  if (progressFrame === null) progressFrame = timestamp;
  const elapsed = timestamp - progressFrame;
  const progress = Math.min(elapsed / 1600, 1);
  const percent = Math.round(progress * 100);
  progressFill.style.width = `${percent}%`;
  progressValue.textContent = `${percent}%`;
  progressTrack.setAttribute("aria-valuenow", String(percent));
  if (progress < 1) {
    requestAnimationFrame(animateProgress);
  } else {
    progressCaption.textContent = "Build complete. Nice work!";
    progressButton.disabled = false;
    progressButton.innerHTML = 'Run again <span aria-hidden="true">↻</span>';
    progressFrame = null;
  }
}
progressButton.addEventListener("click", () => {
  if (progressFrame !== null) return;
  progressFill.style.width = "0%";
  progressValue.textContent = "0%";
  progressTrack.setAttribute("aria-valuenow", "0");
  progressCaption.textContent = "Building your progress…";
  progressButton.disabled = true;
  progressButton.textContent = "Working…";
  requestAnimationFrame(animateProgress);
});

// Filtering and search share one render function so both criteria apply simultaneously.
const projectItems = [...document.querySelectorAll(".project-item")];
const filterButtons = [...document.querySelectorAll(".filter-button")];
const projectSearch = document.querySelector("#project-search");
const projectCount = document.querySelector("#project-count");
const emptyProjects = document.querySelector("#empty-projects");
let activeFilter = "all";
function filterProjects() {
  const query = projectSearch.value.trim().toLowerCase();
  let visibleCount = 0;
  projectItems.forEach((project) => {
    const matchesCategory = activeFilter === "all" || project.dataset.category === activeFilter;
    const matchesSearch = project.dataset.name.toLowerCase().includes(query);
    const isVisible = matchesCategory && matchesSearch;
    project.hidden = !isVisible;
    if (isVisible) visibleCount += 1;
  });
  projectCount.textContent = `${visibleCount} ${visibleCount === 1 ? "PROJECT" : "PROJECTS"}`;
  emptyProjects.hidden = visibleCount > 0;
}
filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((filterButton) => {
      const isActive = filterButton === button;
      filterButton.classList.toggle("is-active", isActive);
      filterButton.setAttribute("aria-pressed", String(isActive));
    });
    filterProjects();
  });
});
projectSearch.addEventListener("input", filterProjects);

// Modal event listeners support the close button, backdrop, Escape key, and focus return.
const modalBackdrop = document.querySelector("#modal-backdrop");
const modalDialog = document.querySelector("#demo-modal");
const openModalButton = document.querySelector("#open-modal");
const closeModalButtons = [document.querySelector("#close-modal"), document.querySelector("#modal-done")];
function closeModal() {
  modalBackdrop.hidden = true;
  document.body.classList.remove("modal-open");
  openModalButton.focus();
}
openModalButton.addEventListener("click", () => {
  modalBackdrop.hidden = false;
  document.body.classList.add("modal-open");
  modalDialog.focus();
});
closeModalButtons.forEach((button) => button.addEventListener("click", closeModal));
modalBackdrop.addEventListener("click", (event) => {
  if (event.target === modalBackdrop) closeModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modalBackdrop.hidden) closeModal();
});

// Accordion buttons toggle their controlled panel and expose the state to assistive technology.
document.querySelectorAll(".accordion-trigger").forEach((trigger) => {
  trigger.addEventListener("click", () => {
    const isExpanded = trigger.getAttribute("aria-expanded") === "true";
    const panel = document.getElementById(trigger.getAttribute("aria-controls"));
    trigger.setAttribute("aria-expanded", String(!isExpanded));
    panel.hidden = isExpanded;
  });
});

// Form validation uses browser validity checks and explicit, accessible status feedback.
const newsletterForm = document.querySelector("#newsletter-form");
const newsletterEmail = document.querySelector("#newsletter-email");
const formMessage = document.querySelector("#form-message");
newsletterEmail.addEventListener("input", () => {
  newsletterEmail.removeAttribute("aria-invalid");
  formMessage.textContent = "";
  formMessage.className = "form-message";
});
newsletterForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!newsletterEmail.validity.valid || !newsletterEmail.value.trim()) {
    newsletterEmail.setAttribute("aria-invalid", "true");
    formMessage.textContent = "Enter a valid email address to join the list.";
    formMessage.classList.add("is-error");
    newsletterEmail.focus();
    return;
  }
  formMessage.textContent = "You’re on the list. Thanks for joining!";
  formMessage.classList.add("is-success");
  newsletterForm.reset();
});

// IntersectionObserver reveals each section as it enters view; the fallback keeps content visible.
const revealItems = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}
