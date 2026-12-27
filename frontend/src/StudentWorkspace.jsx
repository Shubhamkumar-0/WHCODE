import { useCallback, useEffect, useMemo, useState } from "react";
import { apiRequest } from "./api.js";

const resourceLabels = {
  note: "Written note",
  pdf: "PDF material",
  "important-question": "Important question",
  "previous-year-question": "Previous-year question",
  "exam-prep": "Exam preparation",
};

function StudentWorkspace({ user, onLogout }) {
  const [section, setSection] = useState("dashboard");
  const [path, setPath] = useState(null);
  const [semesters, setSemesters] = useState([]);
  const [selectedSemesterId, setSelectedSemesterId] = useState("");
  const [subjects, setSubjects] = useState([]);
  const [recentResources, setRecentResources] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [units, setUnits] = useState([]);
  const [resources, setResources] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [subjectsLoading, setSubjectsLoading] = useState(false);
  const [resourceLoading, setResourceLoading] = useState(false);
  const [assignmentPending, setAssignmentPending] = useState(false);
  const [error, setError] = useState("");

  const selectedSubject = useMemo(
    () => subjects.find((subject) => subject.id === selectedSubjectId),
    [subjects, selectedSubjectId],
  );
  const filteredSubjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    return subjects.filter((subject) =>
      `${subject.code ?? ""} ${subject.name}`.toLowerCase().includes(query),
    );
  }, [search, subjects]);

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoading(true);
      setError("");
      try {
        if (!user.branchId || !user.currentSemester) {
          setPath(null);
          setSemesters([]);
          setSelectedSemesterId("");
          setSubjects([]);
          setSelectedSubjectId("");
          setUnits([]);
          setResources([]);
          setRecentResources([]);
          setAssignmentPending(true);
          return;
        }
        const pathData = await apiRequest("/academic/me/path");
        if (!active) return;
        setPath(pathData);
        setAssignmentPending(false);
        const [semesterList, recentList] = await Promise.all([
          pathData?.branch?.id
            ? apiRequest(`/academic/semesters?branchId=${encodeURIComponent(pathData.branch.id)}`)
            : Promise.resolve([]),
          apiRequest("/resources?limit=5"),
        ]);
        if (!active) return;
        setSemesters(semesterList);
        setSelectedSemesterId(
          pathData?.semester?.id ?? semesterList[0]?.id ?? "",
        );
        setRecentResources(recentList.slice(0, 5));
      } catch (requestError) {
        if (active && requestError.code === "ACADEMIC_PATH_NOT_FOUND") {
          setPath(null);
          setSemesters([]);
          setSelectedSemesterId("");
          setSubjects([]);
          setSelectedSubjectId("");
          setUnits([]);
          setResources([]);
          setRecentResources([]);
          setAssignmentPending(true);
        } else if (active) {
          setError(requestError.message);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, [user.branchId, user.currentSemester]);

  useEffect(() => {
    let active = true;
    async function loadSemesterSubjects() {
      if (!selectedSemesterId) {
        setSubjects([]);
        setSelectedSubjectId("");
        return;
      }
      setSubjectsLoading(true);
      setError("");
      setUnits([]);
      setResources([]);
      try {
        const subjectList = await apiRequest(
          `/academic/subjects?semesterId=${encodeURIComponent(selectedSemesterId)}`,
        );
        if (!active) return;
        setSubjects(subjectList);
        setSelectedSubjectId(subjectList[0]?.id ?? "");
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setSubjectsLoading(false);
      }
    }
    loadSemesterSubjects();
    return () => {
      active = false;
    };
  }, [selectedSemesterId]);

  const loadSubjectResources = useCallback(async (subjectId) => {
    setResourceLoading(true);
    setError("");
    setUnits([]);
    setResources([]);
    try {
      const [unitList, resourceList] = await Promise.all([
        apiRequest(`/academic/units?subjectId=${encodeURIComponent(subjectId)}`),
        apiRequest(`/resources?subjectId=${encodeURIComponent(subjectId)}`),
      ]);
      const unitsWithTopics = await Promise.all(
        unitList.map(async (unit) => ({
          ...unit,
          topics: await apiRequest(
            `/academic/topics?unitId=${encodeURIComponent(unit.id)}`,
          ),
        })),
      );
      setUnits(unitsWithTopics);
      setResources(resourceList);
    } catch (requestError) {
      setError(requestError.message);
      setUnits([]);
      setResources([]);
    } finally {
      setResourceLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedSubjectId) loadSubjectResources(selectedSubjectId);
  }, [selectedSubjectId, loadSubjectResources]);

  async function handleLogout() {
    setError("");
    try {
      await onLogout();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function showMaterials(subjectId) {
    if (subjectId) setSelectedSubjectId(subjectId);
    setSection("materials");
  }

  if (loading) {
    return <div className="app-loading" role="status">Loading your learning workspace...</div>;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#dashboard" onClick={(event) => {
          event.preventDefault();
          setSection("dashboard");
        }}>
          <span className="brand-mark">W</span>
          <span className="brand-name">WHCODE<small>LEARN</small></span>
        </a>
        <div className="sidebar-label">LEARNING SPACE</div>
        <nav className="main-navigation" aria-label="Main navigation">
          {[
            ["dashboard", "Overview", "⌂"],
            ["courses", "My courses", "▦"],
            ["materials", "Study materials", "▤"],
          ].map(([id, label, icon]) => (
            <button
              className={`nav-item ${section === id ? "active" : ""}`}
              key={id}
              onClick={() => setSection(id)}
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
          <div><strong>Student account</strong><span>{user.name}</span></div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <span>WHCODE</span><span aria-hidden="true">/</span>
            <strong>{section === "dashboard" ? "Overview" : section === "courses" ? "My courses" : "Study materials"}</strong>
          </div>
          <div className="topbar-actions">
            <div className="profile-chip">
              <span className="profile-avatar">{user.name?.slice(0, 1).toUpperCase()}</span>
              <span className="profile-name">{user.name}</span>
            </div>
            <button className="text-button" type="button" onClick={handleLogout}>Log out</button>
          </div>
        </header>

        <main className="page-content">
          <div className="page-heading">
            <div>
              <p className="page-eyebrow">LEARN / LPU</p>
              <h1>{section === "dashboard" ? "Your learning space" : section === "courses" ? "My courses" : "Study materials"}</h1>
              <p className="page-subtitle">A clear path through your university learning resources.</p>
            </div>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          {assignmentPending && (
            <div className="enrollment-notice" role="status">
              <span className="enrollment-notice-mark" aria-hidden="true">i</span>
              <div>
                <strong>Course details are pending</strong>
                <p>Your account is ready. An administrator will assign your course and semester, and your learning materials will appear here.</p>
              </div>
            </div>
          )}

          {section === "dashboard" && (
            <>
              <section className="student-profile-card">
                <span className="context-mark" aria-hidden="true">
                  {path?.university?.name?.slice(0, 1) ?? "L"}
                </span>
                <div className="context-copy">
                  <span className="section-kicker">STUDENT PROFILE</span>
                  <h2>{user.name}</h2>
                  <p>{user.studentId || user.email}</p>
                  <p>
                    {[path?.university?.name, path?.course?.name, path?.branch?.name]
                      .filter(Boolean)
                      .join(" · ") || "Academic program not assigned"}
                  </p>
                  <p>
                    {path?.semester
                      ? `Semester ${path.semester.number}${path.semester.academicYear ? ` · ${path.semester.academicYear}` : ""}`
                      : "Current semester not assigned"}
                  </p>
                </div>
              </section>
              <section className="content-section student-section">
                <div className="section-heading">
                <div><span className="section-kicker">SEMESTER {path?.semester?.number ?? "—"}</span><h2>Subjects</h2></div>
                  <button className="text-button" onClick={() => setSection("courses")}>View all →</button>
                </div>
                {assignmentPending
                  ? <EnrollmentEmptyState title="Subjects will appear here" message="Your course and semester are added to your account." />
                  : subjectsLoading
                    ? <p className="loading-copy" role="status">Loading subjects...</p>
                    : <SubjectGrid subjects={subjects.slice(0, 4)} onSelect={showMaterials} />}
              </section>
              <section className="content-section student-section">
                <div className="section-heading">
                  <div><span className="section-kicker">LATEST UPDATES</span><h2>Recently added materials</h2></div>
                </div>
                {assignmentPending
                  ? <EnrollmentEmptyState title="Study materials are on the way" message="Materials will appear here after your course is assigned." />
                  : <ResourceList resources={recentResources} />}
              </section>
            </>
          )}

          {section === "courses" && (
            <section className="content-section page-section">
              <div className="section-heading">
              <div><span className="section-kicker">{path?.course?.name ?? "ACADEMIC PATH PENDING"}{path?.branch?.code ? ` · ${path.branch.code}` : ""}</span><h2>Subjects in Semester {semesters.find((item) => item.id === selectedSemesterId)?.number ?? "—"}</h2></div>
                <div className="student-course-filters">
                  <label className="semester-picker">
                    <span>Semester</span>
                    <select value={selectedSemesterId} onChange={(event) => setSelectedSemesterId(event.target.value)}>
                      {semesters.map((item) => <option key={item.id} value={item.id}>Semester {item.number}</option>)}
                    </select>
                  </label>
                  <label className="search-box course-search">
                    <span className="search-icon" aria-hidden="true">⌕</span>
                    <span className="visually-hidden">Search subjects</span>
                    <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search subjects..." />
                  </label>
                </div>
              </div>
              {assignmentPending
                ? <EnrollmentEmptyState title="Your subjects are not assigned yet" message="Your course and semester will appear here after an administrator assigns them." />
                : subjectsLoading
                  ? <p className="loading-copy" role="status">Loading subjects...</p>
                  : <SubjectGrid subjects={filteredSubjects} onSelect={showMaterials} />}
            </section>
          )}

          {section === "materials" && (
            <section className="content-section page-section">
              <div className="material-toolbar">
                <div>
                  <span className="section-kicker">SEMESTER {semesters.find((item) => item.id === selectedSemesterId)?.number ?? "—"}</span>
                  <h2>Browse study resources</h2>
                </div>
                <label className="semester-picker subject-picker">
                  <span>Subject</span>
                  <select
                    value={selectedSubjectId}
                    onChange={(event) => setSelectedSubjectId(event.target.value)}
                    disabled={!subjects.length}
                  >
                    {!subjects.length && <option value="">No subjects assigned</option>}
                    {subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>{subject.name}</option>
                    ))}
                  </select>
                </label>
              </div>
              {selectedSubject && (
                <div className="material-subject-banner">
                  <span className="material-subject-code">{selectedSubject.code}</span>
                  <div><h3>{selectedSubject.name}</h3><p>{units.length} units</p></div>
                </div>
              )}
              {resourceLoading ? (
                <p className="loading-copy" role="status">Loading course materials...</p>
              ) : (
                <>
                  {units.length > 0 && (
                    <div className="unit-list">
                      {units.map((unit) => (
                        <article className="unit-card" key={unit.id}>
                          <div className="unit-heading">
                            <span className="unit-number">{unit.order ?? ""}</span>
                            <div><span className="section-kicker">UNIT</span><h3>{unit.title}</h3></div>
                          </div>
                          {unit.topics.map((topic) => (
                            <div className="topic-item" key={topic.id}>
                              <div className="topic-row">
                                <span className="topic-dot" aria-hidden="true" />
                                <div className="topic-copy"><strong>{topic.title}</strong></div>
                              </div>
                            </div>
                          ))}
                        </article>
                      ))}
                    </div>
                  )}
                  <div className="student-section">
                    <div className="section-heading"><div><span className="section-kicker">NOTES, QUESTIONS AND EXAM MATERIALS</span><h2>Resources</h2></div></div>
                    {assignmentPending
                      ? <EnrollmentEmptyState title="Resources will appear here" message="Once your course is assigned, you can browse its notes and exam materials." />
                      : <ResourceList resources={resources} units={units} />}
                  </div>
                </>
              )}
            </section>
          )}
          <footer className="page-footer"><span>WHCODE Learn</span><span>University learning resources</span></footer>
        </main>
      </div>
    </div>
  );
}

function SubjectGrid({ subjects, onSelect }) {
  if (!subjects.length) {
    return <div className="empty-state compact-empty"><h3>No subjects available</h3><p>Your administrator has not added subjects to this semester yet.</p></div>;
  }
  return (
    <div className="subject-grid">
      {subjects.map((subject, index) => (
        <button className="subject-card" key={subject.id} onClick={() => onSelect(subject.id)}>
          <span className={`subject-mark mark-${index % 4}`} aria-hidden="true">{subject.code?.slice(-2) ?? "—"}</span>
          <span className="subject-card-copy">
            <span className="subject-code">{subject.code}</span>
            <span className="subject-title">{subject.name}</span>
            <span className="subject-meta">{subject.credits ? `${subject.credits} credits` : "Open course materials"}</span>
          </span>
          <span className="subject-arrow" aria-hidden="true">↗</span>
        </button>
      ))}
    </div>
  );
}

function EnrollmentEmptyState({ title, message }) {
  return (
    <div className="empty-state compact-empty">
      <h3>{title}</h3>
      <p>{message}</p>
    </div>
  );
}

function ResourceList({ resources, units = [] }) {
  if (!resources.length) {
    return <div className="empty-state compact-empty"><h3>No study resources available</h3><p>Resources added for your courses will appear here.</p></div>;
  }
  return (
    <div className="resource-list">
      {resources.map((resource) => (
        <article className="resource-row" key={resource.id}>
          <div>
            <span className="section-kicker">{resourceLabels[resource.type] ?? resource.type}</span>
            <h3>{resource.title}</h3>
            <span className="resource-scope">
              {units
                .flatMap((unit) =>
                  unit.topics.map((topic) => ({
                    topicId: topic.id,
                    topicTitle: topic.title,
                    unitTitle: unit.title,
                  })),
                )
                .find((topic) => topic.topicId === resource.topicId)?.topicTitle ??
                resource.topicTitle ??
                units.find((unit) => unit.id === resource.unitId)?.title ??
                resource.unitTitle ??
                resource.subjectName ??
                "Course-wide material"}
            </span>
            {resource.body && <p>{resource.body}</p>}
          </div>
          {resource.type === "pdf" && (
            <a className="text-button" href={`/api/resources/${encodeURIComponent(resource.id)}/file`} target="_blank" rel="noreferrer">
              Open PDF →
            </a>
          )}
        </article>
      ))}
    </div>
  );
}

export default StudentWorkspace;
