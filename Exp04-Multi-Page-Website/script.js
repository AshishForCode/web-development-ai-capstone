import { validateContact, validateEmail } from "./validation.js";

const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".primary-nav");

if (menuButton && navigation) {
  menuButton.addEventListener("click", () => {
    const expanded = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!expanded));
    menuButton.setAttribute("aria-label", expanded ? "Open menu" : "Close menu");
    navigation.classList.toggle("is-open", !expanded);
  });

  navigation.querySelectorAll("a").forEach((link) => {
    const target = new URL(link.href, window.location.href);
    const current = new URL(window.location.href);
    const targetPath = target.pathname.replace(/\/index\.html$/, "/").replace(/\/?$/, "/");
    const currentPath = current.pathname.replace(/\/index\.html$/, "/").replace(/\/?$/, "/");
    if (targetPath === currentPath) {
      link.setAttribute("aria-current", "page");
    }
  });
}

const contactForm = document.querySelector(".contact-form");
if (contactForm) {
  const fieldNames = ["name", "email", "phone", "subject", "message"];
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(contactForm).entries());
    const errors = validateContact(values);

    fieldNames.forEach((name) => {
      const field = contactForm.elements.namedItem(name);
      const errorElement = document.getElementById(`${name}-error`);
      errorElement.textContent = errors[name] ?? "";
      field.setAttribute("aria-invalid", String(Boolean(errors[name])));
    });

    const status = contactForm.querySelector(".form-status");
    if (Object.keys(errors).length) {
      status.textContent = "";
      contactForm.elements.namedItem(fieldNames.find((name) => errors[name])).focus();
      return;
    }
    status.textContent = "Thanks for your note. This demo doesn’t send messages, but your form is looking good.";
    contactForm.reset();
    fieldNames.forEach((name) => {
      contactForm.elements.namedItem(name).removeAttribute("aria-invalid");
    });
  });
}

document.querySelectorAll(".newsletter-form").forEach((form) => {
  const emailField = form.elements.namedItem("email");
  const message = form.querySelector(".form-message");
  emailField.setAttribute("aria-describedby", "newsletter-message");
  message.id = "newsletter-message";
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const valid = validateEmail(emailField.value);
    emailField.setAttribute("aria-invalid", String(!valid));
    message.textContent = valid
      ? "Thanks for signing up. We’ll keep it occasional."
      : emailField.value.trim()
        ? "Please enter a valid email address."
        : "Please enter your email address.";
    if (!valid) emailField.focus();
    else form.reset();
  });
});
