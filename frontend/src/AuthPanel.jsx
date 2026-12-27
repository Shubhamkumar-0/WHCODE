import { useState } from "react";
import { apiRequest } from "./api.js";

function AuthPanel({ onAuthenticated, onPreview, initialError = "" }) {
  const [mode, setMode] = useState("student-login");
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);
  const registering = mode === "register";

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const values = new FormData(event.currentTarget);
    const body = {
      email: values.get("email"),
      password: values.get("password"),
      ...(registering ? { name: values.get("name") } : {}),
    };
    const path = registering
      ? "/auth/register"
      : mode === "admin-login"
        ? "/auth/admin/login"
        : "/auth/login";

    try {
      await apiRequest(path, { method: "POST", body });
      await onAuthenticated();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setError("");
  }

  return (
    <main className="auth-page">
      <section className="auth-shell" aria-labelledby="auth-title">
        <aside className="auth-showcase">
          <div className="auth-brand">
            <span className="brand-mark" aria-hidden="true">W</span>
            <span className="brand-name">WHCODE<small>LEARN</small></span>
          </div>
          <div className="auth-showcase-copy">
            <span className="auth-overline">A LEARNING SPACE FOR LPU STUDENTS</span>
            <h2>Your studies, in one clear place.</h2>
            <p>
              Find course notes, important questions, and exam resources,
              organized around your semester.
            </p>
          </div>
          <div className="auth-feature-list" aria-label="Learning features">
            <div className="auth-feature-item">
              <span aria-hidden="true">01</span>
              <div><strong>Course-wise notes</strong><small>Keep study materials easy to find</small></div>
            </div>
            <div className="auth-feature-item">
              <span aria-hidden="true">02</span>
              <div><strong>Semester navigation</strong><small>Move through your subjects with ease</small></div>
            </div>
            <div className="auth-feature-item">
              <span aria-hidden="true">03</span>
              <div><strong>Exam preparation</strong><small>Questions and revision in one place</small></div>
            </div>
          </div>
          <p className="auth-showcase-footer">WHCODE Learn <span aria-hidden="true">·</span> Built for focused study</p>
        </aside>

        <div className="auth-form-panel">
          <div className="auth-form-topline">
            <span>{registering ? "CREATE YOUR ACCOUNT" : "WELCOME TO WHCODE"}</span>
            {registering ? (
              <span>
                Have an account?{" "}
                <button type="button" onClick={() => changeMode("student-login")}>Sign in</button>
              </span>
            ) : (
              <span>
                New here?{" "}
                <button type="button" onClick={() => changeMode("register")}>Create account</button>
              </span>
            )}
          </div>

          <div className="auth-content">
            <p className="auth-kicker">
              {registering ? "GET STARTED" : mode === "admin-login" ? "ADMINISTRATOR ACCESS" : "STUDENT ACCESS"}
            </p>
            <h1 id="auth-title">
              {registering ? "Create your account" : mode === "admin-login" ? "Admin sign in" : "Welcome back"}
            </h1>
            <p className="auth-subtitle">
              {registering
                ? "A few details, then you’re ready to learn."
                : mode === "admin-login"
                  ? "Sign in to manage learning content."
                  : "Sign in to continue to your learning space."}
            </p>

            {!registering && (
              <div className="auth-role-switch" role="group" aria-label="Sign in as">
                <button
                  type="button"
                  className={mode === "student-login" ? "selected" : ""}
                  aria-pressed={mode === "student-login"}
                  onClick={() => changeMode("student-login")}
                >
                  Student
                </button>
                <button
                  type="button"
                  className={mode === "admin-login" ? "selected" : ""}
                  aria-pressed={mode === "admin-login"}
                  onClick={() => changeMode("admin-login")}
                >
                  Administrator
                </button>
              </div>
            )}

            {error && <p className="form-error" role="alert">{error}</p>}

            <form className="auth-form" onSubmit={handleSubmit}>
              {registering && (
                <label>
                  Full name
                  <input name="name" autoComplete="name" placeholder="Your name" required maxLength={120} />
                </label>
              )}
              <label>
                Email address
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="you@university.edu"
                  required
                  maxLength={254}
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  name="password"
                  autoComplete={registering ? "new-password" : "current-password"}
                  placeholder={registering ? "Create a password" : "Enter your password"}
                  required
                  minLength={10}
                  maxLength={128}
                />
              </label>
              {registering && <p className="auth-password-hint">Use at least 10 characters.</p>}
              <button className="button auth-submit" type="submit" disabled={busy}>
                {busy ? "Please wait..." : registering ? "Create account" : "Sign in"}
                {!busy && <span aria-hidden="true">→</span>}
              </button>
            </form>

            <button className="auth-preview-link" type="button" onClick={onPreview}>
              Explore the sample workspace
            </button>
          </div>
          <p className="auth-form-footer">Lovely Professional University <span aria-hidden="true">·</span> WHCODE Learn</p>
        </div>
      </section>
    </main>
  );
}

export default AuthPanel;
