import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Button from "../components/Button";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { passwordStrength } from "../utils/validation";

const INITIAL = {
  name: "",
  email: "",
  username: "",
  password: "",
  confirm: "",
};

function Register() {
  const navigate = useNavigate();
  const toast = useToast();
  const { register } = useAuth();

  const [form, setForm] = useState(INITIAL);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const strength = passwordStrength(form.password);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirm) {
      setError("Passwords don't match.");
      return;
    }

    setSubmitting(true);
    try {
      await register(form);
      toast.success("Account created! Welcome to the arena.");
      navigate("/arena", { replace: true });
    } catch (err) {
      setError(err.message || "Could not create your account.");
      toast.error(err.message || "Sign-up failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <aside className="auth-brand-panel">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">SA</span>
          <span className="brand-text">
            Stranger<span>Arena</span>
          </span>
        </Link>

        <div className="auth-brand-quote">
          <h1>Start proving what you know.</h1>
          <p>
            Create your free account and get matched with players at your
            exact level in seconds.
          </p>

          <ul className="auth-bullets">
            <li>✅ Free forever</li>
            <li>✅ Find opponents near you</li>
            <li>✅ Real XP progression</li>
          </ul>
        </div>

        <div className="auth-brand-foot">
          <span>© {new Date().getFullYear()} StrangerArena</span>
        </div>
      </aside>

      <main className="auth-form-panel">
        <div className="auth-form-inner">
          <span className="eyebrow">CREATE ACCOUNT</span>
          <h2>Join the arena.</h2>
          <p className="auth-sub">Takes less than 30 seconds.</p>

          {error && <div className="auth-error" role="alert">{error}</div>}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <label className="auth-field">
              <span>Full name</span>
              <input
                type="text"
                name="name"
                autoComplete="name"
                placeholder="Jay Raman"
                value={form.name}
                onChange={handleChange}
                required
              />
            </label>

            <label className="auth-field">
              <span>Email</span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </label>

            <label className="auth-field">
              <span>Username</span>
              <input
                type="text"
                name="username"
                autoComplete="username"
                placeholder="jay.dev"
                value={form.username}
                onChange={handleChange}
                required
              />
            </label>

            <label className="auth-field">
              <span>Password</span>
              <div className="auth-input-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  value={form.password}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  className="auth-eye"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "🙈" : "👁"}
                </button>
              </div>

              {form.password && (
                <div className={`auth-strength level-${strength.level}`}>
                  <div className="auth-strength-bar">
                    <div style={{ width: `${strength.percent}%` }} />
                  </div>
                  <span>{strength.label}</span>
                </div>
              )}
            </label>

            <label className="auth-field">
              <span>Confirm password</span>
              <input
                type={showPassword ? "text" : "password"}
                name="confirm"
                autoComplete="new-password"
                placeholder="Repeat your password"
                value={form.confirm}
                onChange={handleChange}
                required
              />
            </label>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={submitting}
            >
              {submitting ? "Creating account…" : "Create account →"}
            </Button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </div>
      </main>
    </div>
  );
}

export default Register;