"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AuthGate } from "@/components/auth-gate";
import { api, errorMessage } from "@/lib/api";

interface Student {
  _id: string;
  name: string;
  rollNo: string;
  email: string;
  course: string;
  year: number;
  gpa: number;
}
interface StudentStats { total: number; perCourse: { course: string; count: number; averageGpa: number }[] }
interface StudentForm { name: string; rollNo: string; email: string; course: string; year: string; gpa: string }
const initialForm: StudentForm = { name: "", rollNo: "", email: "", course: "CSE", year: "1", gpa: "0" };

function StudentManager() {
  const [students, setStudents] = useState<Student[]>([]);
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [form, setForm] = useState<StudentForm>(initialForm);
  const [editing, setEditing] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [list, aggregate] = await Promise.all([
        api.get<{ students: Student[] }>(`/students?search=${encodeURIComponent(search)}&limit=100`),
        api.get<StudentStats>("/students/stats")
      ]);
      setStudents(list.students);
      setStats(aggregate);
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }, [search]);

  useEffect(() => { void load(); }, [load]);

  function startEdit(student: Student) {
    setEditing(student._id);
    setForm({ name: student.name, rollNo: student.rollNo, email: student.email, course: student.course, year: String(student.year), gpa: String(student.gpa) });
  }

  function cancelEdit() {
    setEditing(null);
    setForm(initialForm);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const body = { ...form, year: Number(form.year), gpa: Number(form.gpa) };
    try {
      if (editing) await api.patch(`/students/${encodeURIComponent(editing)}`, body);
      else await api.post("/students", body);
      cancelEdit();
      await load();
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  async function remove(student: Student) {
    if (!window.confirm(`Remove ${student.name} from the directory?`)) return;
    setError("");
    try {
      await api.delete(`/students/${encodeURIComponent(student._id)}`);
      await load();
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }

  return (
    <div className="workspace-page">
      <div className="workspace-heading"><div><p className="eyebrow">ADMINISTRATION</p><h1>Student management</h1><p>Manage the directory and see course-level academic summaries.</p></div><span className="admin-pill">Admin only</span></div>
      <div className="stats-grid"><article className="stat-card"><span>STUDENTS</span><strong>{stats?.total ?? "—"}</strong><small>Across all courses</small></article>{stats?.perCourse.map((group) => <article className="stat-card" key={group.course}><span>{group.course}</span><strong>{group.count}</strong><small>Avg. GPA {group.averageGpa.toFixed(2)}</small></article>)}</div>
      <div className="student-layout">
        <form className="student-form panel" onSubmit={save}>
          <div className="panel-title"><span className="step-index">{editing ? "EDIT" : "NEW"}</span><div><h2>{editing ? "Update student" : "Add a student"}</h2><p>Student details are validated by the API.</p></div></div>
          <label className="field" htmlFor="student-name">Name<input id="student-name" required maxLength={80} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label className="field" htmlFor="student-roll">Roll number<input id="student-roll" required maxLength={20} value={form.rollNo} onChange={(event) => setForm({ ...form, rollNo: event.target.value })} /></label>
          <label className="field" htmlFor="student-email">Email<input id="student-email" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
          <div className="form-row"><label className="field" htmlFor="student-course">Course<select id="student-course" value={form.course} onChange={(event) => setForm({ ...form, course: event.target.value })}><option>CSE</option><option>ECE</option><option>ME</option><option>CE</option></select></label><label className="field" htmlFor="student-year">Year<input id="student-year" type="number" min="1" max="4" required value={form.year} onChange={(event) => setForm({ ...form, year: event.target.value })} /></label></div>
          <label className="field" htmlFor="student-gpa">GPA<input id="student-gpa" type="number" min="0" max="10" step="0.01" required value={form.gpa} onChange={(event) => setForm({ ...form, gpa: event.target.value })} /></label>
          {error && <p className="inline-error" role="alert">{error}</p>}
          <button className="button button-dark full-width" type="submit" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Add student"}</button>
          {editing && <button className="quiet-button full-width" type="button" onClick={cancelEdit}>Cancel edit</button>}
        </form>
        <section className="student-directory panel">
          <div className="directory-heading"><div><h2>Student directory</h2><p>{students.length} records shown</p></div><input aria-label="Search students" type="search" placeholder="Search name, roll, email…" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
          <div className="table-scroll"><table><thead><tr><th>Student</th><th>Course</th><th>Year</th><th>GPA</th><th><span className="visually-hidden">Actions</span></th></tr></thead><tbody>
            {students.map((student) => <tr key={student._id}><td><strong>{student.name}</strong><small>{student.rollNo} · {student.email}</small></td><td><span className="course-tag">{student.course}</span></td><td>{student.year}</td><td>{student.gpa.toFixed(2)}</td><td><div className="row-actions"><button type="button" onClick={() => startEdit(student)}>Edit</button><button type="button" onClick={() => remove(student)}>Remove</button></div></td></tr>)}
            {!students.length && <tr><td className="empty-table" colSpan={5}>No students found. Add one or try a different search.</td></tr>}
          </tbody></table></div>
        </section>
      </div>
    </div>
  );
}

export default function StudentsPage() {
  return <AuthGate adminOnly><StudentManager /></AuthGate>;
}
