const navigation = document.querySelector("#navbarContent");
const navbar = document.querySelector(".site-nav");

navigation.addEventListener("click", (event) => {
  const link = event.target.closest(".nav-link");
  if (!link) return;

  const openMenu = bootstrap.Collapse.getInstance(navigation);
  if (openMenu && window.innerWidth < 992) openMenu.hide();
});

function updateNavbar() {
  navbar.classList.toggle("navbar-scrolled", window.scrollY > 20);
}
window.addEventListener("scroll", updateNavbar, { passive: true });
updateNavbar();

const newsletterForm = document.querySelector("#newsletter-form");
const newsletterEmail = document.querySelector("#newsletter-email");
const newsletterStatus = document.querySelector("#newsletter-status");

newsletterForm.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!newsletterEmail.validity.valid) {
    newsletterStatus.textContent = "Please enter a valid work email.";
    newsletterEmail.focus();
    return;
  }

  newsletterStatus.textContent = `Thanks — updates will be sent to ${newsletterEmail.value}.`;
  newsletterForm.reset();
});
