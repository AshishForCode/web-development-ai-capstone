const rows = document.querySelector("#student-rows");
const searchInput = document.querySelector("#search-input");
const resultCount = document.querySelector("#result-count");
const dialog = document.querySelector("#student-dialog");
const form = document.querySelector("#student-form");
const formError = document.querySelector("#form-error");
const toast = document.querySelector("#toast");
const offlineBanner = document.querySelector("#offline-banner");

let currentCourse = "";
let currentPage = 1;
let currentTotalPages = 1;
let editingId = null;
let searchTimer;
let toastTimer;

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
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
    throw new Error("Unable to reach the student API.");
  }
  if (response.status === 503) offlineBanner.hidden = false;
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    const validation = result.details ? Object.values(result.details).join(" ") : "";
    throw new Error(result.message || validation || result.error || "Something went wrong. Please try again.");
  }
  offlineBanner.hidden = true;
  return response.status === 204 ? null : response.json();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2600);
}

function studentMarkup(student) {
  const initials = student.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return `<tr data-id="${escapeHtml(student._id)}">
    <td><div class="student-cell"><span class="student-avatar">${escapeHtml(initials)}</span><div><strong>${escapeHtml(student.name)}</strong><small>${escapeHtml(student.email)}</small></div></div></td>
    <td><span class="roll-number">${escapeHtml(student.rollNo)}</span></td>
    <td><span class="course-badge course-${escapeHtml(student.course)}">${escapeHtml(student.course)}</span></td>
    <td><span class="year-label">Year ${escapeHtml(student.year)}</span></td>
    <td><span class="gpa-value">${Number(student.gpa).toFixed(2)}</span><span class="gpa-scale"> / 10</span></td>
    <td><div class="row-actions"><button type="button" data-action="edit" aria-label="Edit ${escapeHtml(student.name)}">Edit</button><button type="button" data-action="delete" aria-label="Delete ${escapeHtml(student.name)}">Delete</button></div></td>
  </tr>`;
}

async function loadStudents() {
  rows.innerHTML = '<tr><td class="table-message" colspan="6">Loading students...</td></tr>';
  const params = new URLSearchParams({ page: String(currentPage), limit: "10" });
  if (searchInput.value.trim()) params.set("search", searchInput.value.trim());
  if (currentCourse) params.set("course", currentCourse);
  try {
    const { students, pagination } = await request(`/api/students?${params}`);
    rows.innerHTML = students.length
      ? students.map(studentMarkup).join("")
      : '<tr><td class="table-message" colspan="6">No students match these filters.</td></tr>';
    resultCount.textContent = `${pagination.total} ${pagination.total === 1 ? "student" : "students"} found`;
    currentTotalPages = Math.max(1, pagination.pages);
    document.querySelector("#page-number").textContent = String(currentPage);
    document.querySelector("#page-summary").textContent = `Showing ${students.length ? (currentPage - 1) * pagination.limit + 1 : 0}–${Math.min(currentPage * pagination.limit, pagination.total)} of ${pagination.total}`;
    document.querySelector("#previous-page").disabled = currentPage <= 1;
    document.querySelector("#next-page").disabled = currentPage >= currentTotalPages;
  } catch (error) {
    rows.innerHTML = `<tr><td class="table-message error-message" colspan="6">${escapeHtml(error.message)}</td></tr>`;
    resultCount.textContent = "";
  }
}

async function loadStats() {
  try {
    const { total, perCourse } = await request("/api/students/stats");
    const count = perCourse.reduce((sum, entry) => sum + entry.count, 0);
    const average = count
      ? perCourse.reduce((sum, entry) => sum + entry.averageGpa * entry.count, 0) / count
      : 0;
    const top = [...perCourse].sort((a, b) => b.count - a.count)[0];
    document.querySelector("#stat-total").textContent = String(total);
    document.querySelector("#stat-gpa").textContent = average.toFixed(2);
    document.querySelector("#stat-top-course").textContent = top?.course || "—";
    document.querySelector("#stat-top-count").textContent = top ? `${top.count} enrolled students` : "By student count";
  } catch (error) {
    document.querySelector("#stat-total").textContent = "—";
    showToast(error.message);
  }
}

function openDialog(student) {
  editingId = student?._id || null;
  form.reset();
  formError.textContent = "";
  document.querySelector("#dialog-title").textContent = editingId ? "Edit student" : "Add student";
  if (student) {
    for (const field of ["name", "rollNo", "email", "course", "year", "gpa"]) {
      form.elements[field].value = student[field];
    }
  }
  dialog.showModal();
  form.elements.name.focus();
}

document.querySelector("#add-student").addEventListener("click", () => openDialog());
document.querySelector("#close-dialog").addEventListener("click", () => dialog.close());
document.querySelector("#cancel-dialog").addEventListener("click", () => dialog.close());
document.querySelectorAll(".filter-chip").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelector(".filter-chip.active").classList.remove("active");
    button.classList.add("active");
    currentCourse = button.dataset.course;
    currentPage = 1;
    loadStudents();
  });
});
searchInput.addEventListener("input", () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => {
    currentPage = 1;
    loadStudents();
  }, 250);
});
document.querySelector("#previous-page").addEventListener("click", () => {
  if (currentPage > 1) { currentPage -= 1; loadStudents(); }
});
document.querySelector("#next-page").addEventListener("click", () => {
  if (currentPage < currentTotalPages) { currentPage += 1; loadStudents(); }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  formError.textContent = "";
  const values = Object.fromEntries(new FormData(form).entries());
  values.name = values.name.trim();
  values.rollNo = values.rollNo.trim().toUpperCase();
  values.email = values.email.trim().toLowerCase();
  values.year = Number(values.year);
  values.gpa = Number(values.gpa);
  try {
    await request(editingId ? `/api/students/${encodeURIComponent(editingId)}` : "/api/students", {
      method: editingId ? "PATCH" : "POST",
      body: JSON.stringify(values)
    });
    dialog.close();
    showToast(editingId ? "Student updated" : "Student added");
    await Promise.all([loadStudents(), loadStats()]);
  } catch (error) {
    formError.textContent = error.message;
  }
});

rows.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const row = button.closest("tr");
  const id = row.dataset.id;
  if (button.dataset.action === "edit") {
    try {
      const { student } = await request(`/api/students/${encodeURIComponent(id)}`);
      openDialog(student);
    } catch (error) {
      showToast(error.message);
    }
  } else if (button.dataset.action === "delete" && window.confirm("Delete this student record?")) {
    try {
      await request(`/api/students/${encodeURIComponent(id)}`, { method: "DELETE" });
      showToast("Student deleted");
      if (currentPage > 1 && rows.querySelectorAll("tr[data-id]").length === 1) currentPage -= 1;
      await Promise.all([loadStudents(), loadStats()]);
    } catch (error) {
      showToast(error.message);
    }
  }
});

loadStudents();
loadStats();
