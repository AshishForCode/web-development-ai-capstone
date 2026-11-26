const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");

function closeMenu() {
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Open navigation");
  navigation.classList.remove("is-open");
}

menuButton.addEventListener("click", () => {
  const isExpanded = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isExpanded));
  menuButton.setAttribute("aria-label", isExpanded ? "Open navigation" : "Close navigation");
  navigation.classList.toggle("is-open", !isExpanded);
});

navigation.addEventListener("click", (event) => {
  if (event.target.closest("a")) closeMenu();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
    closeMenu();
    menuButton.focus();
  }
});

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

const contactForm = document.querySelector("#contact-form");
const formStatus = document.querySelector("#form-status");
const formFields = [...contactForm.querySelectorAll("input, textarea")];

formFields.forEach((field) => {
  field.addEventListener("input", () => {
    field.removeAttribute("aria-invalid");
    formStatus.textContent = "";
    formStatus.classList.remove("is-error");
  });
});

contactForm.addEventListener("submit", (event) => {
  event.preventDefault();
  formStatus.classList.remove("is-error");

  const invalidFields = formFields.filter((field) => !field.validity.valid);
  formFields.forEach((field) => {
    if (!field.validity.valid) field.setAttribute("aria-invalid", "true");
  });

  if (invalidFields.length) {
    formStatus.textContent = "Please enter your name, a valid email, and a message of at least 10 characters.";
    formStatus.classList.add("is-error");
    invalidFields[0].focus();
    return;
  }

  const formData = new FormData(contactForm);
  const subject = `Portfolio inquiry from ${formData.get("name")}`;
  const body = `Hi Ashish,\n\n${formData.get("message")}\n\n${formData.get("name")}\n${formData.get("email")}`;
  const mailto = `mailto:ashishworks174@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  formStatus.textContent = "Your email draft is ready. If your email app didn’t open, write to ashishworks174@gmail.com.";
  window.location.href = mailto;
});
