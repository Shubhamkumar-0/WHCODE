import { useEffect, useState } from "react";
import { apiRequest } from "./api.js";

const academicDefinitions = {
  universities: {
    label: "Universities",
    singular: "university",
    fields: [
      { name: "name", label: "University name", required: true },
      { name: "code", label: "Code", required: true },
    ],
  },
  courses: {
    label: "Courses",
    singular: "course",
    parent: "universities",
    parentField: "universityId",
    parentLabel: "University",
    fields: [
      { name: "name", label: "Course name", required: true },
      { name: "code", label: "Code", required: true },
    ],
  },
  branches: {
    label: "Branches",
    singular: "branch",
    parent: "courses",
    parentField: "courseId",
    parentLabel: "Course",
    fields: [
      { name: "name", label: "Branch name", required: true },
      { name: "code", label: "Code", required: true },
    ],
  },
  semesters: {
    label: "Semesters",
    singular: "semester",
    parent: "branches",
    parentField: "branchId",
    parentLabel: "Branch",
    fields: [
      { name: "number", label: "Semester number", type: "number", required: true },
      { name: "academicYear", label: "Academic year", required: true },
    ],
  },
  subjects: {
    label: "Subjects",
    singular: "subject",
    parent: "semesters",
    parentField: "semesterId",
    parentLabel: "Semester",
    fields: [
      { name: "name", label: "Subject name", required: true },
      { name: "code", label: "Code", required: true },
      { name: "credits", label: "Credits", type: "number" },
    ],
  },
  units: {
    label: "Units",
    singular: "unit",
    parent: "subjects",
    parentField: "subjectId",
    parentLabel: "Subject",
    fields: [
      { name: "title", label: "Unit title", required: true },
      { name: "order", label: "Order", type: "number", required: true },
    ],
  },
  topics: {
    label: "Topics",
    singular: "topic",
    parent: "units",
    parentField: "unitId",
    parentLabel: "Unit",
    fields: [
      { name: "title", label: "Topic title", required: true },
      { name: "order", label: "Order", type: "number", required: true },
    ],
  },
};

const resourceTypes = [
  ["note", "Written note"],
  ["pdf", "PDF study material"],
  ["important-question", "Important question"],
  ["previous-year-question", "Previous-year question"],
  ["exam-prep", "Exam preparation"],
];

function AdminPanel({ user, onLogout }) {
  const [section, setSection] = useState("students");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function logout() {
    setError("");
    try {
      await onLogout();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#admin" onClick={(event) => event.preventDefault()}>
          <span className="brand-mark">W</span>
          <span className="brand-name">WHCODE<small>ADMIN</small></span>
        </a>
        <div className="sidebar-label">ADMINISTRATION</div>
        <nav className="main-navigation" aria-label="Admin navigation">
          {[
            ["students", "Students", "♙"],
            ["academic", "Academic structure", "▦"],
            ["resources", "Learning resources", "▤"],
          ].map(([id, label, icon]) => (
            <button
              className={`nav-item ${section === id ? "active" : ""}`}
              key={id}
              onClick={() => {
                setSection(id);
                setError("");
                setNotice("");
              }}
              aria-current={section === id ? "page" : undefined}
            >
              <span className="nav-icon" aria-hidden="true">{icon}</span>
              <span>{label}</span>
              {section === id && <span className="active-mark" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="sidebar-footer-mark" aria-hidden="true">✦</span>
          <div><strong>Administrator</strong><span>{user.name}</span></div>
        </div>
      </aside>
      <div className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>WHCODE</span><span aria-hidden="true">/</span><strong>Admin panel</strong></div>
          <div className="topbar-actions">
            <span className="profile-name">{user.name}</span>
            <button className="text-button" type="button" onClick={logout}>Log out</button>
          </div>
        </header>
        <main className="page-content">
          <div className="page-heading">
            <div><p className="page-eyebrow">LEARN / ADMIN</p><h1>{section === "students" ? "Manage students" : section === "academic" ? "Academic structure" : "Learning resources"}</h1><p className="page-subtitle">Manage the university learning workspace.</p></div>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && <p className="form-notice" role="status">{notice}</p>}
          {section === "students" && <StudentManager setError={setError} setNotice={setNotice} />}
          {section === "academic" && <AcademicManager setError={setError} setNotice={setNotice} />}
          {section === "resources" && <ResourceManager setError={setError} setNotice={setNotice} />}
        </main>
      </div>
    </div>
  );
}

function AcademicManager({ setError, setNotice }) {
  const [entity, setEntity] = useState("universities");
  const [items, setItems] = useState([]);
  const [parents, setParents] = useState([]);
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(false);
  const definition = academicDefinitions[entity];

  async function reload() {
    setLoading(true);
    setError("");
    try {
      const [list, parentList] = await Promise.all([
        apiRequest(`/admin/academic/${entity}`),
        definition.parent
          ? apiRequest(`/admin/academic/${definition.parent}`)
          : Promise.resolve([]),
      ]);
      setItems(list);
      setParents(parentList);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setEditingId("");
    setForm({});
    reload();
  }, [entity]);

  function editItem(item) {
    setEditingId(item.id);
    setForm({
      [definition.parentField]: item[definition.parentField] ?? "",
      ...Object.fromEntries(definition.fields.map(({ name }) => [name, item[name] ?? ""])),
    });
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    const body = { ...form };
    for (const field of definition.fields) {
      if (field.type === "number" && body[field.name] !== "") {
        body[field.name] = Number(body[field.name]);
      }
    }
    try {
      await apiRequest(
        editingId
          ? `/admin/academic/${entity}/${encodeURIComponent(editingId)}`
          : `/admin/academic/${entity}`,
        { method: editingId ? "PATCH" : "POST", body },
      );
      setNotice(`Academic record ${editingId ? "updated" : "created"}.`);
      setForm({});
      setEditingId("");
      await reload();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function removeItem(item) {
    if (!window.confirm(`Delete "${item.name ?? item.title ?? item.code}"?`)) return;
    setError("");
    setNotice("");
    try {
      await apiRequest(`/admin/academic/${entity}/${encodeURIComponent(item.id)}`, { method: "DELETE" });
      setNotice("Academic record deleted.");
      await reload();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <section className="admin-content">
      <div className="admin-toolbar">
        <label className="semester-picker">
          <span>Manage</span>
          <select value={entity} onChange={(event) => setEntity(event.target.value)}>
            {Object.entries(academicDefinitions).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
          </select>
        </label>
      </div>
      <div className="admin-columns">
        <form className="admin-form" onSubmit={submit}>
          <h2>{editingId ? `Edit ${definition.singular}` : `Add ${definition.singular}`}</h2>
          {definition.parent && (
            <label>{definition.parentLabel}
              <select
                required
                value={form[definition.parentField] ?? ""}
                onChange={(event) => setForm({ ...form, [definition.parentField]: event.target.value })}
              >
                <option value="">Select {definition.parentLabel.toLowerCase()}</option>
                {parents.map((item) => <option key={item.id} value={item.id}>{item.name ?? item.title ?? `Semester ${item.number}`}</option>)}
              </select>
            </label>
          )}
          {definition.fields.map((field) => (
            <label key={field.name}>{field.label}
              <input
                type={field.type ?? "text"}
                min={field.type === "number" ? "1" : undefined}
                required={field.required}
                value={form[field.name] ?? ""}
                onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}
              />
            </label>
          ))}
          <div className="admin-form-actions">
            <button className="button auth-submit" type="submit">{editingId ? "Save changes" : "Add record"}</button>
            {editingId && <button className="button button-outline" type="button" onClick={() => { setEditingId(""); setForm({}); }}>Cancel</button>}
          </div>
        </form>
        <div className="admin-list">
          <h2>{definition.label}</h2>
          {loading ? <p className="loading-copy" role="status">Loading records...</p> : items.length === 0 ? <p className="muted-copy">No records yet.</p> : items.map((item) => (
            <article className="admin-row" key={item.id}>
              <div><strong>{item.name ?? item.title ?? `Semester ${item.number}`}</strong><span>{item.code ?? item.academicYear ?? ""}</span></div>
              <div className="admin-row-actions">
                <button className="text-button" type="button" onClick={() => editItem(item)}>Edit</button>
                <button className="text-button danger-button" type="button" onClick={() => removeItem(item)}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function StudentManager({ setError, setNotice }) {
  const [students, setStudents] = useState([]);
  const [branches, setBranches] = useState([]);
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState({ currentSemester: "1" });
  const [loading, setLoading] = useState(true);

  async function reload() {
    setLoading(true);
    setError("");
    try {
      const [studentList, branchList] = await Promise.all([
        apiRequest("/admin/students"),
        apiRequest("/admin/academic/branches"),
      ]);
      setStudents(studentList);
      setBranches(branchList);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { reload(); }, []);

  function editStudent(student) {
    setEditingId(student.id);
    setForm({
      name: student.name,
      email: student.email,
      studentId: student.studentId ?? "",
      branchId: student.branchId ?? "",
      currentSemester: String(student.currentSemester ?? 1),
    });
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    const body = { ...form, currentSemester: Number(form.currentSemester) };
    if (editingId && !body.password) delete body.password;
    if (editingId && !body.studentId) delete body.studentId;
    try {
      await apiRequest(
        editingId ? `/admin/students/${encodeURIComponent(editingId)}` : "/admin/students",
        { method: editingId ? "PATCH" : "POST", body },
      );
      setNotice(`Student ${editingId ? "updated" : "created"}.`);
      setForm({ currentSemester: "1" });
      setEditingId("");
      await reload();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function removeStudent(student) {
    if (!window.confirm(`Delete student "${student.name}"?`)) return;
    setError("");
    setNotice("");
    try {
      await apiRequest(`/admin/students/${encodeURIComponent(student.id)}`, { method: "DELETE" });
      setNotice("Student account deleted.");
      await reload();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="admin-columns">
      <form className="admin-form" onSubmit={submit}>
        <h2>{editingId ? "Edit student" : "Add student"}</h2>
        <label>Full name<input required value={form.name ?? ""} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
        <label>Email<input type="email" required value={form.email ?? ""} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
        <label>Student ID<input required={!editingId} value={form.studentId ?? ""} onChange={(event) => setForm({ ...form, studentId: event.target.value })} /></label>
        {!editingId && <label>Temporary password<input type="password" minLength="10" required value={form.password ?? ""} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>}
        <label>Branch<select required value={form.branchId ?? ""} onChange={(event) => setForm({ ...form, branchId: event.target.value })}><option value="">Select branch</option>{branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></label>
        <label>Current semester<select required value={form.currentSemester ?? "1"} onChange={(event) => setForm({ ...form, currentSemester: event.target.value })}>{Array.from({ length: 8 }, (_, index) => <option key={index + 1} value={index + 1}>Semester {index + 1}</option>)}</select></label>
        <div className="admin-form-actions"><button className="button auth-submit" type="submit">{editingId ? "Save changes" : "Create student"}</button>{editingId && <button className="button button-outline" type="button" onClick={() => { setEditingId(""); setForm({ currentSemester: "1" }); }}>Cancel</button>}</div>
      </form>
      <div className="admin-list">
        <h2>Student accounts</h2>
        {loading ? <p className="loading-copy" role="status">Loading students...</p> : students.length === 0 ? <p className="muted-copy">No students yet.</p> : students.map((student) => (
          <article className="admin-row" key={student.id}>
            <div><strong>{student.name}</strong><span>{student.email} · {student.studentId ?? "No student ID"}</span></div>
            <div className="admin-row-actions"><button className="text-button" type="button" onClick={() => editStudent(student)}>Edit</button><button className="text-button danger-button" type="button" onClick={() => removeStudent(student)}>Delete</button></div>
          </article>
        ))}
      </div>
    </div>
  );
}

function ResourceManager({ setError, setNotice }) {
  const [resources, setResources] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [units, setUnits] = useState([]);
  const [topics, setTopics] = useState([]);
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState({ type: "note" });
  const [loading, setLoading] = useState(true);

  async function reload() {
    setLoading(true);
    setError("");
    try {
      const [resourceList, subjectList, unitList, topicList] = await Promise.all([
        apiRequest("/resources"),
        apiRequest("/admin/academic/subjects"),
        apiRequest("/admin/academic/units"),
        apiRequest("/admin/academic/topics"),
      ]);
      setResources(resourceList);
      setSubjects(subjectList);
      setUnits(unitList);
      setTopics(topicList);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { reload(); }, []);

  function editResource(resource) {
    setEditingId(resource.id);
    setForm({
      type: resource.type,
      title: resource.title,
      body: resource.body ?? "",
      subjectId: resource.subjectId ?? "",
      unitId: resource.unitId ?? "",
      topicId: resource.topicId ?? "",
    });
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    const formElement = event.currentTarget;
    const formData = new FormData();
    for (const key of ["type", "title", "body", "subjectId", "unitId", "topicId"]) {
      if (form[key]) formData.set(key, form[key]);
    }
    const file = formElement.elements.namedItem("file")?.files?.[0];
    if (file) formData.set("file", file);
    if (form.type === "pdf" && !file && !editingId) {
      setError("Select a PDF file to upload.");
      return;
    }
    try {
      await apiRequest(
        editingId ? `/admin/resources/${encodeURIComponent(editingId)}` : "/admin/resources",
        { method: editingId ? "PATCH" : "POST", body: formData },
      );
      setNotice(`Resource ${editingId ? "updated" : "added"}.`);
      setForm({ type: "note" });
      setEditingId("");
      formElement.reset();
      await reload();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function removeResource(resource) {
    if (!window.confirm(`Delete resource "${resource.title}"?`)) return;
    setError("");
    setNotice("");
    try {
      await apiRequest(`/admin/resources/${encodeURIComponent(resource.id)}`, { method: "DELETE" });
      setNotice("Resource deleted.");
      await reload();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="admin-columns resource-admin-columns">
      <form className="admin-form" onSubmit={submit}>
        <h2>{editingId ? "Edit resource" : "Add resource"}</h2>
        <label>Resource type<select value={form.type ?? "note"} onChange={(event) => setForm({ ...form, type: event.target.value })}>{resourceTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label>Title<input required value={form.title ?? ""} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
        <label>Subject<select required value={form.subjectId ?? ""} onChange={(event) => setForm({ ...form, subjectId: event.target.value })}><option value="">Select subject</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></label>
        <label>Unit (optional)<select value={form.unitId ?? ""} onChange={(event) => setForm({ ...form, unitId: event.target.value })}><option value="">Subject-level</option>{units.map((unit) => <option key={unit.id} value={unit.id}>{unit.title}</option>)}</select></label>
        <label>Topic (optional)<select value={form.topicId ?? ""} onChange={(event) => setForm({ ...form, topicId: event.target.value })}><option value="">No topic selected</option>{topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.title}</option>)}</select></label>
        {form.type !== "pdf" && <label>Written content<textarea rows="5" required value={form.body ?? ""} onChange={(event) => setForm({ ...form, body: event.target.value })} /></label>}
        {form.type === "pdf" && <label>PDF file<input name="file" type="file" accept="application/pdf,.pdf" required={!editingId} /></label>}
        <div className="admin-form-actions"><button className="button auth-submit" type="submit">{editingId ? "Save resource" : "Add resource"}</button>{editingId && <button className="button button-outline" type="button" onClick={() => { setEditingId(""); setForm({ type: "note" }); }}>Cancel</button>}</div>
      </form>
      <div className="admin-list">
        <h2>Existing resources</h2>
        {loading ? <p className="loading-copy" role="status">Loading resources...</p> : resources.length === 0 ? <p className="muted-copy">No resources yet.</p> : resources.map((resource) => (
          <article className="admin-row" key={resource.id}>
            <div><strong>{resource.title}</strong><span>{resource.type} · {resource.fileName ?? "Written content"}</span></div>
            <div className="admin-row-actions"><button className="text-button" type="button" onClick={() => editResource(resource)}>Edit</button><button className="text-button danger-button" type="button" onClick={() => removeResource(resource)}>Delete</button></div>
          </article>
        ))}
      </div>
    </div>
  );
}

export default AdminPanel;
