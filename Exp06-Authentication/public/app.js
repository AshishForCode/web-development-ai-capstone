const authCard = document.querySelector("#auth-card");
const welcome = document.querySelector("#welcome");
const profileCard = document.querySelector("#profile-card");
const usersSection = document.querySelector("#users-section");
const tabs = [...document.querySelectorAll(".tab")];
const loginForm = document.querySelector("#login-panel");
const registerForm = document.querySelector("#register-panel");
const toast = document.querySelector("#toast");

let toastTimer;

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function setTab(tabName) {
  const isRegister = tabName === "register";
  tabs.forEach((tab) => {
    const active = tab.id === `${tabName}-tab`;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  loginForm.hidden = isRegister;
  registerForm.hidden = !isRegister;
  clearFormErrors(loginForm);
  clearFormErrors(registerForm);
}

function clearFormErrors(form) {
  form.querySelectorAll(".field-error, .form-error").forEach((element) => {
    element.textContent = "";
  });
  form.querySelectorAll("[aria-invalid='true']").forEach((element) => {
    element.removeAttribute("aria-invalid");
  });
}

function showFormErrors(form, error) {
  const fields = error.fields || {};
  for (const [field, message] of Object.entries(fields)) {
    const input = form.elements.namedItem(field);
    const errorElement = form.querySelector(`#${form.id.replace("-panel", "")}-${field}-error`);
    if (input && errorElement) {
      input.setAttribute("aria-invalid", "true");
      errorElement.textContent = message;
    } else {
      form.querySelector(".form-error").textContent = message;
    }
  }
  if (!Object.keys(fields).length) {
    form.querySelector(".form-error").textContent = error.message;
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2800);
}

async function request(url, options = {}) {
  const token = sessionStorage.getItem("authToken");
  const headers = { ...options.headers };
  if (options.body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(url, { ...options, headers });
  } catch {
    throw new Error("Unable to reach the API. Check that the server is running.");
  }

  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    const error = new Error(result.error || "Something went wrong. Please try again.");
    error.fields = result.fields || {};
    error.status = response.status;
    throw error;
  }
  return response.status === 204 ? null : response.json();
}

function showSignedOut() {
  authCard.hidden = false;
  welcome.hidden = false;
  profileCard.hidden = true;
  usersSection.hidden = true;
  sessionStorage.removeItem("authToken");
}

async function loadProfile() {
  const { user } = await request("/api/auth/me");
  authCard.hidden = true;
  welcome.hidden = true;
  profileCard.hidden = false;
  document.querySelector("#profile-heading").textContent = user.name;
  document.querySelector("#profile-email").textContent = user.email;
  document.querySelector("#profile-avatar").textContent = user.name.trim().charAt(0).toUpperCase();
  document.querySelector("#profile-role").textContent = user.role;
  document.querySelector("#profile-role").className = `role-badge role-${escapeHtml(user.role)}`;
  document.querySelector("#profile-access").textContent = user.role === "admin" ? "Administrator" : "Standard user";
  document.querySelector("#profile-created").textContent = new Date(user.createdAt).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  });

  if (user.role === "admin") {
    usersSection.hidden = false;
    await loadUsers(user._id);
  } else {
    usersSection.hidden = true;
  }
}

async function loadUsers(currentUserId) {
  const usersBody = document.querySelector("#users-body");
  const usersError = document.querySelector("#users-error");
  usersError.textContent = "";
  try {
    const { users } = await request("/api/users");
    document.querySelector("#user-count").textContent = `${users.length} ${users.length === 1 ? "account" : "accounts"}`;
    usersBody.innerHTML = users.map((user) => `
      <tr>
        <td><span class="table-avatar">${escapeHtml(user.name.trim().charAt(0).toUpperCase())}</span>${escapeHtml(user.name)}${user._id === currentUserId ? '<span class="you-label">you</span>' : ""}</td>
        <td>${escapeHtml(user.email)}</td>
        <td><span class="role-badge role-${escapeHtml(user.role)}">${escapeHtml(user.role)}</span></td>
        <td>${escapeHtml(new Date(user.createdAt).toLocaleDateString())}</td>
        <td>${user._id === currentUserId ? "" : `<button class="delete-user" type="button" data-user-id="${escapeHtml(user._id)}" aria-label="Delete ${escapeHtml(user.name)}">Remove</button>`}</td>
      </tr>`).join("");
    if (!users.length) {
      usersBody.innerHTML = '<tr><td class="table-message" colspan="5">No users found.</td></tr>';
    }
  } catch (error) {
    usersBody.innerHTML = '<tr><td class="table-message" colspan="5">Unable to load users.</td></tr>';
    usersError.textContent = error.message;
  }
}

async function submitAuthForm(form, endpoint) {
  clearFormErrors(form);
  const values = Object.fromEntries(new FormData(form).entries());
  if (values.name) values.name = values.name.trim();
  if (values.email) values.email = values.email.trim();
  try {
    const result = await request(`/api/auth/${endpoint}`, {
      method: "POST",
      body: JSON.stringify(values)
    });
    sessionStorage.setItem("authToken", result.token);
    await loadProfile();
  } catch (error) {
    showFormErrors(form, error);
  }
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => setTab(tab.id === "register-tab" ? "register" : "login"));
});

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  submitAuthForm(loginForm, "login");
});
registerForm.addEventListener("submit", (event) => {
  event.preventDefault();
  submitAuthForm(registerForm, "register");
});

document.querySelector("#logout-button").addEventListener("click", () => {
  showSignedOut();
  setTab("login");
});

document.querySelector("#users-body").addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-user-id]");
  if (!button || !window.confirm("Remove this account? This cannot be undone.")) return;
  button.disabled = true;
  try {
    await request(`/api/users/${encodeURIComponent(button.dataset.userId)}`, { method: "DELETE" });
    showToast("Account removed.");
    await loadProfile();
  } catch (error) {
    button.disabled = false;
    document.querySelector("#users-error").textContent = error.message;
  }
});

async function initialize() {
  if (!sessionStorage.getItem("authToken")) return;
  try {
    await loadProfile();
  } catch {
    showSignedOut();
  }
}

initialize();
