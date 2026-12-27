import { useEffect, useState } from "react";
import AdminPanel from "./AdminPanel.jsx";
import AuthPanel from "./AuthPanel.jsx";
import { apiRequest } from "./api.js";
import StudentWorkspace from "./StudentWorkspace.jsx";
import { semesterSubjects, subjects } from "./data/learnDemoData.js";

const navigation = [
  { id: "dashboard", label: "Overview", icon: "⌂" },
  { id: "courses", label: "My courses", icon: "▦" },
  { id: "resources", label: "Study materials", icon: "▤" },
  { id: "exams", label: "Exam preparation", icon: "◷" },
];

const sectionTitles = {
  dashboard: "Overview",
  courses: "My courses",
  resources: "Study materials",
  exams: "Exam preparation",
};

function DemoWorkspace() {
  const [activeSection, setActiveSection] = useState("dashboard");
  const [semester, setSemester] = useState("4");
  const [search, setSearch] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState(subjects[0].id);
  const [openTopic, setOpenTopic] = useState("");

  const availableSubjects = semesterSubjects[semester] ?? [];
  const filteredSubjects = availableSubjects.filter((subject) =>
    subject.title.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const selectedSubject =
    availableSubjects.find((subject) => subject.id === selectedSubjectId) ??
    availableSubjects[0];
  const totalTopics = availableSubjects.reduce(
    (total, subject) =>
      total +
      subject.units.reduce((unitTotal, unit) => unitTotal + unit.topics.length, 0),
    0,
  );

  function showSubject(subjectId) {
    setSelectedSubjectId(subjectId);
    setOpenTopic("");
    setActiveSection("resources");
  }

  function showSection(sectionId) {
    setActiveSection(sectionId);
    setSearch("");
  }

  function renderSubjectCards() {
    if (availableSubjects.length === 0) {
      return (
        <div className="empty-state">
          <span className="empty-state-icon" aria-hidden="true">▦</span>
          <h3>Semester {semester} content is not added yet</h3>
          <p>
            This demo currently includes sample B.Tech CSE material for
            Semester 4. Other semesters can be added when their syllabus is
            available.
          </p>
        </div>
      );
    }

    if (filteredSubjects.length === 0) {
      return (
        <div className="empty-state compact-empty">
          <h3>No matching subjects</h3>
          <p>Try a different search term.</p>
        </div>
      );
    }

    return (
      <div className="subject-grid">
        {filteredSubjects.map((subject, index) => (
          <button
            className="subject-card"
            key={subject.id}
            onClick={() => showSubject(subject.id)}
          >
            <span className={`subject-mark mark-${index % 4}`} aria-hidden="true">
              {subject.code.slice(-2)}
            </span>
            <span className="subject-card-copy">
              <span className="subject-code">{subject.code}</span>
              <span className="subject-title">{subject.title}</span>
              <span className="subject-meta">
                {subject.unitCount ?? subject.units.length} units
                <span aria-hidden="true"> · </span>
                {subject.credits
                  ? `${subject.credits} credits`
                  : `${subject.units.reduce(
                      (count, unit) => count + unit.topics.length,
                      0,
                    )} topics`}
              </span>
            </span>
            <span className="subject-arrow" aria-hidden="true">↗</span>
          </button>
        ))}
      </div>
    );
  }

  function renderSemesterPicker() {
    return (
      <label className="semester-picker">
        <span>Semester</span>
        <select
          value={semester}
          onChange={(event) => {
            setSemester(event.target.value);
            setSearch("");
            setOpenTopic("");
          }}
        >
          {Array.from({ length: 8 }, (_, index) => {
            const value = String(index + 1);
            return (
              <option key={value} value={value}>
                Semester {value}
              </option>
            );
          })}
        </select>
      </label>
    );
  }

  function renderDashboard() {
    return (
      <>
        <section className="welcome-banner">
          <div className="welcome-banner-copy">
            <span className="banner-kicker">YOUR ACADEMIC SPACE</span>
            <h2>Make this semester count.</h2>
            <p>
              Keep your subjects, study notes, and revision in one focused
              space.
            </p>
            <button
              className="button button-light"
              onClick={() => showSection("courses")}
            >
              Explore my courses <span aria-hidden="true">→</span>
            </button>
          </div>
          <div className="banner-decoration" aria-hidden="true">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="banner-book">W</div>
            <span className="banner-spark spark-one">✳</span>
            <span className="banner-spark spark-two">✦</span>
          </div>
          <span className="banner-corner-label">LEARN</span>
        </section>

        <section className="stats-grid" aria-label="Study overview">
          <article className="stat-card">
            <span className="stat-icon stat-icon-blue" aria-hidden="true">▦</span>
            <span className="stat-label">Subjects this semester</span>
            <strong>{availableSubjects.length || "—"}</strong>
            <span className="stat-footnote">
              {semester === "4"
                ? "B.Tech CSE · Semester 4"
                : availableSubjects.length > 0
                  ? "Visible core subjects"
                  : "No sample data yet"}
            </span>
          </article>
          <article className="stat-card">
            <span className="stat-icon stat-icon-orange" aria-hidden="true">▤</span>
            <span className="stat-label">Study topics</span>
            <strong>{totalTopics || "—"}</strong>
            <span className="stat-footnote">
              {totalTopics
                ? "Across your sample materials"
                : "Course notes not added yet"}
            </span>
          </article>
          <article className="stat-card">
            <span className="stat-icon stat-icon-green" aria-hidden="true">◷</span>
            <span className="stat-label">Learning path</span>
            <strong>{semester}</strong>
            <span className="stat-footnote">Semester selected</span>
          </article>
        </section>

        <div className="dashboard-columns">
          <section className="content-section">
            <div className="section-heading">
              <div>
                <span className="section-kicker">PICK UP WHERE YOU LEFT OFF</span>
                <h2>Your subjects</h2>
              </div>
              {renderSemesterPicker()}
            </div>
            {renderSubjectCards()}
          </section>

          <aside className="side-card next-step-card">
            <div className="side-card-heading">
              <span className="section-kicker">A GOOD PLACE TO START</span>
              <span className="tiny-accent" aria-hidden="true">✦</span>
            </div>
            {selectedSubject ? (
              <>
                <div className="next-step-icon" aria-hidden="true">↗</div>
                <h3>{selectedSubject.title}</h3>
                <p>
                  {selectedSubject.units[0]
                    ? `Continue with ${selectedSubject.units[0].title} and explore the topic notes.`
                    : "Course details are available; study units and notes have not been added yet."}
                </p>
                <button
                  className="text-button"
                  onClick={() => showSubject(selectedSubject.id)}
                >
                  Open study materials <span aria-hidden="true">→</span>
                </button>
              </>
            ) : (
              <p className="muted-copy">
                Semester 1 and 2 list the visible core courses. Choose
                Semester 4 to browse sample study notes.
              </p>
            )}
          </aside>
        </div>

        <section className="content-section resource-callout">
          <div className="resource-callout-icon" aria-hidden="true">✎</div>
          <div>
            <span className="section-kicker">BUILT FOR YOUR STUDIES</span>
            <h2>One subject at a time.</h2>
            <p>
              Open a subject to browse units and topic notes. The subjects
              shown here are sample content, not an official LPU syllabus.
            </p>
          </div>
          <button
            className="button button-outline"
            onClick={() => showSection("resources")}
          >
            Browse materials <span aria-hidden="true">→</span>
          </button>
        </section>
      </>
    );
  }

  function renderCourses() {
    return (
      <>
        <div className="context-card">
          <div className="context-mark" aria-hidden="true">L</div>
          <div className="context-copy">
            <span className="section-kicker">CURRENT LEARNING PATH</span>
            <h2>Lovely Professional University</h2>
            <p>B.Tech · Computer Science and Engineering</p>
          </div>
          {renderSemesterPicker()}
        </div>
        <div className="section-heading course-list-heading">
          <div>
            <span className="section-kicker">YOUR STUDY PLAN</span>
            <h2>Subjects in Semester {semester}</h2>
          </div>
          <span className="demo-tag">SAMPLE CONTENT</span>
        </div>
        {renderSubjectCards()}
      </>
    );
  }

  function renderResources() {
    if (!selectedSubject) {
      return (
        <section className="content-section page-section">
          {renderSubjectCards()}
        </section>
      );
    }

    return (
      <section className="content-section page-section">
        <div className="material-toolbar">
          <div>
            <span className="section-kicker">B.TECH · CSE · SEMESTER {semester}</span>
            <h2>Browse topic notes</h2>
          </div>
          <label className="semester-picker subject-picker">
            <span>Subject</span>
            <select
              value={selectedSubject.id}
              onChange={(event) => {
                setSelectedSubjectId(event.target.value);
                setOpenTopic("");
              }}
            >
              {availableSubjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="material-subject-banner">
          <span className="material-subject-code">{selectedSubject.code}</span>
          <div>
            <h3>{selectedSubject.title}</h3>
            <p>
              {selectedSubject.unitCount ?? selectedSubject.units.length} units
              {selectedSubject.units.length > 0 && (
                <>
                  <span aria-hidden="true"> · </span>
                  Written topic summaries
                </>
              )}
            </p>
          </div>
          <span className="demo-tag">SAMPLE CONTENT</span>
        </div>

        {selectedSubject.units.length === 0 ? (
          <div className="empty-state compact-empty">
            <h3>Study notes are not added yet</h3>
            <p>
              The course name, credits, and unit count are available. Unit
              titles and notes were not included in the provided course list.
            </p>
          </div>
        ) : (
          <div className="unit-list">
            {selectedSubject.units.map((unit, index) => (
              <article className="unit-card" key={unit.title}>
                <div className="unit-heading">
                  <span className="unit-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <span className="section-kicker">UNIT {index + 1}</span>
                    <h3>{unit.title}</h3>
                  </div>
                  <span className="unit-topic-count">
                    {unit.topics.length} topics
                  </span>
                </div>
                <div className="topic-list">
                  {unit.topics.map((topic) => {
                    const topicKey = `${unit.title}-${topic.title}`;
                    const isOpen = openTopic === topicKey;
                    return (
                      <div className="topic-item" key={topic.title}>
                        <div className="topic-row">
                          <span className="topic-dot" aria-hidden="true" />
                          <div className="topic-copy">
                            <strong>{topic.title}</strong>
                            <span>{topic.minutes} min read</span>
                          </div>
                          <button
                            className="text-button topic-button"
                            aria-expanded={isOpen}
                            onClick={() => setOpenTopic(isOpen ? "" : topicKey)}
                          >
                            {isOpen ? "Close notes" : "Read notes"}
                            <span aria-hidden="true">
                              {isOpen ? "−" : "→"}
                            </span>
                          </button>
                        </div>
                        {isOpen && (
                          <p className="topic-notes">{topic.notes}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    );
  }

  function renderExamPreparation() {
    return (
      <section className="content-section page-section">
        <div className="exam-intro-card">
          <span className="exam-icon" aria-hidden="true">◷</span>
          <span className="section-kicker">PREPARE WITH A PLAN</span>
          <h2>Build your revision one unit at a time.</h2>
          <p>
            Choose a subject below to review its units and topic notes. Exam
            dates and past papers can be added when verified university
            materials are available.
          </p>
        </div>
        <div className="section-heading course-list-heading">
          <div>
            <span className="section-kicker">REVISION MATERIALS</span>
            <h2>Choose a subject</h2>
          </div>
          {renderSemesterPicker()}
        </div>
        {renderSubjectCards()}
      </section>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a
          className="brand"
          href="#overview"
          onClick={(event) => {
            event.preventDefault();
            showSection("dashboard");
          }}
          aria-label="WHCODE Learn overview"
        >
          <span className="brand-mark">W</span>
          <span className="brand-name">
            WHCODE
            <small>LEARN</small>
          </span>
        </a>

        <div className="sidebar-label">LEARNING SPACE</div>
        <nav className="main-navigation" aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              className={`nav-item ${activeSection === item.id ? "active" : ""}`}
              key={item.id}
              onClick={() => showSection(item.id)}
              aria-current={activeSection === item.id ? "page" : undefined}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
              {activeSection === item.id && <span className="active-mark" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="sidebar-footer-mark" aria-hidden="true">✦</span>
          <div>
            <strong>Keep learning</strong>
            <span>Your next step starts here.</span>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <span>WHCODE</span>
            <span aria-hidden="true">/</span>
            <strong>{sectionTitles[activeSection]}</strong>
          </div>
          <div className="topbar-actions">
            <label className="search-box">
              <span className="search-icon" aria-hidden="true">⌕</span>
              <span className="visually-hidden">Search subjects</span>
              <input
                type="search"
                placeholder="Search subjects..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setActiveSection("courses");
                }}
              />
              <kbd>/</kbd>
            </label>
            <span className="topbar-divider" />
            <div className="profile-chip" aria-label="Student workspace">
              <span className="profile-avatar">S</span>
              <span className="profile-name">Student</span>
              <span className="profile-chevron" aria-hidden="true">⌄</span>
            </div>
          </div>
        </header>

        <main className="page-content">
          <div className="page-heading">
            <div>
              <p className="page-eyebrow">LEARN / LPU</p>
              <h1>
                {activeSection === "dashboard"
                  ? "Your learning space"
                  : sectionTitles[activeSection]}
              </h1>
              <p className="page-subtitle">
                A clear path through your university learning resources.
              </p>
            </div>
            <span className="demo-tag page-demo-tag">
              <span className="status-dot" />
              DEMO WORKSPACE
            </span>
          </div>

          {activeSection === "dashboard" && renderDashboard()}
          {activeSection === "courses" && (
            <section className="content-section page-section">
              {search && (
                <p className="search-summary">
                  Results for <strong>“{search}”</strong>
                </p>
              )}
              {renderCourses()}
            </section>
          )}
          {activeSection === "resources" && renderResources()}
          {activeSection === "exams" && renderExamPreparation()}

          <footer className="page-footer">
            <span>WHCODE Learn</span>
            <span>Sample content for interface preview</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [previewMode, setPreviewMode] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest("/auth/me")
      .then((result) => {
        if (active) setUser(result.user);
      })
      .catch((requestError) => {
        if (active && requestError.status !== 401) {
          setSessionError(requestError.message);
        }
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function refreshSession() {
    const result = await apiRequest("/auth/me");
    setUser(result.user);
    setPreviewMode(false);
  }

  async function logout() {
    await apiRequest("/auth/logout", { method: "POST" });
    setUser(null);
    setPreviewMode(false);
  }

  if (checkingSession) {
    return <div className="app-loading" role="status">Checking your session...</div>;
  }

  if (user?.role === "admin") {
    return <AdminPanel user={user} onLogout={logout} />;
  }

  if (user?.role === "student") {
    return <StudentWorkspace user={user} onLogout={logout} />;
  }

  if (previewMode) {
    return (
      <>
        <div className="preview-banner">
          <span>Sample preview — sign in to access your student account.</span>
          <button type="button" className="text-button" onClick={() => setPreviewMode(false)}>
            Exit preview
          </button>
        </div>
        <DemoWorkspace />
      </>
    );
  }

  return (
    <AuthPanel
      initialError={sessionError}
      onAuthenticated={refreshSession}
      onPreview={() => setPreviewMode(true)}
    />
  );
}
