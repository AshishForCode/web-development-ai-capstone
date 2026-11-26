const taskList = document.querySelector("#task-list");
const taskCount = document.querySelector("#task-count");
const searchInput = document.querySelector("#search-input");
const doneFilter = document.querySelector("#done-filter");
const offlineBanner = document.querySelector("#offline-banner");
const createForm = document.querySelector("#create-form");
const createError = document.querySelector("#create-error");
const toast = document.querySelector("#toast");

let searchTimer;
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

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2600);
}

async function request(url, options = {}) {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: { "Content-Type": "application/json", ...options.headers }
    });
  } catch {
    offlineBanner.hidden = false;
    throw new Error("Unable to reach the task API.");
  }

  if (response.status === 503) offlineBanner.hidden = false;
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || "Something went wrong. Please try again.");
  }
  offlineBanner.hidden = true;
  return response.status === 204 ? null : response.json();
}

function taskMarkup(task) {
  return `
    <article class="task-card ${task.done ? "is-done" : ""}" data-id="${escapeHtml(task._id)}">
      <div class="task-main">
        <label class="done-control">
          <input data-action="toggle-done" type="checkbox" ${task.done ? "checked" : ""} aria-label="Mark ${escapeHtml(task.title)} ${task.done ? "not done" : "done"}">
          <span aria-hidden="true"></span>
        </label>
        <div class="task-copy">
          <h3>${escapeHtml(task.title)}</h3>
          ${task.description ? `<p>${escapeHtml(task.description)}</p>` : ""}
        </div>
        <span class="priority-badge priority-${escapeHtml(task.priority)}">${escapeHtml(task.priority)}</span>
        <div class="task-actions">
          <button class="text-button" data-action="edit" type="button" aria-expanded="false">Edit</button>
          <button class="text-button delete-button" data-action="delete" type="button">Delete</button>
        </div>
      </div>
      <form class="inline-edit" hidden>
        <label>Title<input name="title" maxlength="120" required value="${escapeHtml(task.title)}"></label>
        <label>Description<textarea name="description" maxlength="1000" rows="2">${escapeHtml(task.description || "")}</textarea></label>
        <label>Priority<select name="priority">
          <option value="low" ${task.priority === "low" ? "selected" : ""}>Low</option>
          <option value="medium" ${task.priority === "medium" ? "selected" : ""}>Medium</option>
          <option value="high" ${task.priority === "high" ? "selected" : ""}>High</option>
        </select></label>
        <div class="edit-actions">
          <button class="button button-secondary" data-action="cancel-edit" type="button">Cancel</button>
          <button class="button button-primary" type="submit">Save changes</button>
        </div>
        <p class="form-error" role="alert"></p>
      </form>
    </article>`;
}

async function loadTasks() {
  taskList.innerHTML = '<p class="loading-state">Loading your tasks...</p>';
  const params = new URLSearchParams({ limit: "100" });
  if (searchInput.value.trim()) params.set("search", searchInput.value.trim());
  if (doneFilter.value) params.set("done", doneFilter.value);

  try {
    const { tasks, pagination } = await request(`/api/tasks?${params.toString()}`);
    taskList.innerHTML = tasks.length
      ? tasks.map(taskMarkup).join("")
      : '<div class="empty-state"><span aria-hidden="true">✦</span><strong>No tasks here yet</strong><p>Add a task or adjust your filters to see it here.</p></div>';
    taskCount.textContent = `${pagination.total} ${pagination.total === 1 ? "task" : "tasks"}`;
  } catch (error) {
    taskList.innerHTML = `<p class="error-state">${escapeHtml(error.message)}</p>`;
    taskCount.textContent = "";
  }
}

createForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  createError.textContent = "";
  const values = Object.fromEntries(new FormData(createForm).entries());
  values.title = values.title.trim();
  try {
    await request("/api/tasks", { method: "POST", body: JSON.stringify(values) });
    createForm.reset();
    createForm.elements.priority.value = "medium";
    showToast("Task added");
    await loadTasks();
  } catch (error) {
    createError.textContent = error.message;
  }
});

taskList.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const card = button.closest(".task-card");
  const id = card.dataset.id;
  const editForm = card.querySelector(".inline-edit");

  if (button.dataset.action === "edit") {
    editForm.hidden = !editForm.hidden;
    button.setAttribute("aria-expanded", String(!editForm.hidden));
    if (!editForm.hidden) editForm.elements.title.focus();
    return;
  }
  if (button.dataset.action === "cancel-edit") {
    editForm.hidden = true;
    card.querySelector('[data-action="edit"]').setAttribute("aria-expanded", "false");
    return;
  }
  if (button.dataset.action === "delete") {
    if (!window.confirm("Delete this task?")) return;
    try {
      await request(`/api/tasks/${encodeURIComponent(id)}`, { method: "DELETE" });
      showToast("Task deleted");
      await loadTasks();
    } catch (error) {
      showToast(error.message);
    }
  }
});

taskList.addEventListener("change", async (event) => {
  if (event.target.dataset.action !== "toggle-done") return;
  const card = event.target.closest(".task-card");
  try {
    await request(`/api/tasks/${encodeURIComponent(card.dataset.id)}`, {
      method: "PATCH",
      body: JSON.stringify({ done: event.target.checked })
    });
    await loadTasks();
  } catch (error) {
    event.target.checked = !event.target.checked;
    showToast(error.message);
  }
});

taskList.addEventListener("submit", async (event) => {
  if (!event.target.matches(".inline-edit")) return;
  event.preventDefault();
  const form = event.target;
  const card = form.closest(".task-card");
  const values = Object.fromEntries(new FormData(form).entries());
  values.title = values.title.trim();
  const errorMessage = form.querySelector(".form-error");
  errorMessage.textContent = "";

  try {
    await request(`/api/tasks/${encodeURIComponent(card.dataset.id)}`, {
      method: "PATCH",
      body: JSON.stringify(values)
    });
    showToast("Task updated");
    await loadTasks();
  } catch (error) {
    errorMessage.textContent = error.message;
  }
});

searchInput.addEventListener("input", () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(loadTasks, 250);
});
doneFilter.addEventListener("change", loadTasks);

loadTasks();
