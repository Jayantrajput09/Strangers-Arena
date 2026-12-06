import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import Avatar from "../components/Avatar";
import Button from "../components/Button";
import { useUser } from "../context/UserContext";
import { useSocial } from "../context/SocialContext";
import { useChallenges } from "../context/ChallengesContext";
import { useToast } from "../context/ToastContext";
import {
  SKILL_POOL,
  TASK_TEMPLATES,
  COMMON_TAGS,
  QUESTION_STARTERS,
} from "../data/mockData";

const DIFFICULTIES = ["Easy", "Medium", "Hard", "Expert"];
const XP_OPTIONS = [50, 100, 150, 250, 500, 750];
const TIME_LIMITS = ["12 hours", "24 hours", "48 hours", "72 hours"];

function CreateChallenge() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useUser();
  const { userById } = useSocial();
  const { createChallenge } = useChallenges();

  const opponentId = params.get("opponent");
  const opponent = opponentId ? userById(opponentId) : null;

  const [mode, setMode] = useState("manual"); // "manual" | "template"
  const [form, setForm] = useState({
    title: "",
    skill: "",
    difficulty: "Medium",
    xp: 150,
    timeLimit: "24 hours",
    description: "",
    isPublic: !opponent, // if direct, default private
  });
  const [tags, setTags] = useState([]);
  const [customTag, setCustomTag] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(null);

  const selectedTemplate = useMemo(
    () => TASK_TEMPLATES.find((t) => t.id === selectedTemplateId),
    [selectedTemplateId],
  );

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((c) => ({ ...c, [name]: type === "checkbox" ? checked : value }));
    if (errors[name]) {
      setErrors((c) => {
        const n = { ...c };
        delete n[name];
        return n;
      });
    }
  };

  const applyTemplate = (template) => {
    setSelectedTemplateId(template.id);
    setMode("template");
    setForm({
      title: template.title,
      skill: template.skill,
      difficulty: template.difficulty,
      xp: template.xp,
      timeLimit: template.timeLimit,
      description: template.description,
      isPublic: !opponent,
    });
    setTags(template.tags || []);
  };

  const addTag = (tag) => {
    const t = tag.trim().toLowerCase().replace(/^#/, "");
    if (!t) return;
    if (tags.includes(t)) return;
    if (tags.length >= 10) {
      toast.error("Max 10 tags.");
      return;
    }
    setTags((arr) => [...arr, t]);
    setCustomTag("");
  };

  const removeTag = (tag) => setTags((arr) => arr.filter((x) => x !== tag));

  const validate = () => {
    const e = {};
    if (!form.title.trim() || form.title.trim().length < 6)
      e.title = "Title must be at least 6 characters.";
    if (!form.skill) e.skill = "Pick a skill.";
    if (!form.description.trim() || form.description.trim().length < 20)
      e.description = "Description must be at least 20 characters.";
    return e;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      toast.error("Fix the highlighted fields.");
      return;
    }

    setSubmitting(true);

    const isTargeted = Boolean(opponent);

    const data = {
      title: form.title.trim(),
      skill: form.skill,
      difficulty: form.difficulty,
      xp: Number(form.xp),
      timeLimit: form.timeLimit,
      description: form.description.trim(),
      isPublic: isTargeted ? form.isPublic : true,
      targetUserId: isTargeted ? opponent.id : null,
      tags,
    };

    window.setTimeout(async () => {
      try {
        const challenge = await createChallenge(data);
        setCreated(challenge);
        toast.success(
          isTargeted
            ? `Challenge sent to ${opponent.name}.`
            : "Challenge posted to the arena!",
        );
      } catch (err) {
        toast.error(err.message || "Create failed.");
      } finally {
        setSubmitting(false);
      }
    }, 350);
  };

  /* ---------- Success screen ---------- */
  if (created) {
    return (
      <div className="page">
        <section className="section success-page">
          <div className="success-card">
            <div className="success-icon">✓</div>
            <span className="eyebrow">
              {created.targetUser ? "CHALLENGE SENT" : "CHALLENGE POSTED"}
            </span>
            <h1>
              {created.targetUser
                ? "Challenge is on its way."
                : "Your challenge is live."}
            </h1>
            <p>
              {created.targetUser ? (
                <>
                  Sent to <strong>{opponent?.name}</strong>. You'll be notified
                  when they respond.
                </>
              ) : (
                <>
                  Now visible in the arena. Anyone can solve it, comment, and
                  submit.
                </>
              )}
            </p>
            <div className="success-actions">
              <Button
                variant="primary"
                onClick={() => navigate(`/challenge/${created._id}`)}
              >
                View challenge
              </Button>
              <Button to="/challenges" variant="secondary">
                My challenges
              </Button>
              <Button to="/profile" variant="ghost">
                Go to profile
              </Button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page">
      <section className="section create-page">
        <div className="section-heading">
          <span className="eyebrow">CREATE CHALLENGE</span>
          <h1>
            {opponent
              ? `Challenge ${opponent.name.split(" ")[0]}.`
              : "Post a challenge to the arena."}
          </h1>
          <p>
            Write your own, or start from a predefined template. Add tags so
            others can discover it.
          </p>
        </div>

        {/* ---------- Mode selector ---------- */}
        <div className="create-mode-tabs" role="tablist">
          <button
            type="button"
            className={mode === "manual" ? "active" : ""}
            onClick={() => setMode("manual")}
          >
            ✍️ Write manually
          </button>
          <button
            type="button"
            className={mode === "template" ? "active" : ""}
            onClick={() => setMode("template")}
          >
            ⚡ Use template
          </button>
        </div>

        <div className="create-layout">
          {/* ---------- Form ---------- */}
          <form className="create-form" onSubmit={handleSubmit} noValidate>
            {mode === "template" && (
              <div className="form-section">
                <label>Pick a template</label>
                <div className="templates-grid">
                  {TASK_TEMPLATES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`template-card ${
                        selectedTemplateId === t.id ? "active" : ""
                      }`}
                      onClick={() => applyTemplate(t)}
                    >
                      <strong>{t.title}</strong>
                      <span>
                        {t.skill} · {t.difficulty} · ⚡ {t.xp} XP
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="form-section">
              <label htmlFor="title">
                Title <span aria-hidden="true">*</span>
              </label>
              <div className="input-with-hint">
                <input
                  id="title"
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Build a responsive navbar from scratch"
                  maxLength={120}
                  aria-invalid={Boolean(errors.title)}
                />
                <div className="starters-row">
                  {QUESTION_STARTERS.map((w) => (
                    <button
                      key={w}
                      type="button"
                      className="starter-chip"
                      onClick={() =>
                        setForm((c) => ({
                          ...c,
                          title: `${w} `,
                        }))
                      }
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
              {errors.title && <span className="form-error">{errors.title}</span>}
            </div>

            <div className="form-grid">
              <div className="form-section">
                <label htmlFor="skill">
                  Skill <span aria-hidden="true">*</span>
                </label>
                <select
                  id="skill"
                  name="skill"
                  value={form.skill}
                  onChange={handleChange}
                >
                  <option value="">Select a skill</option>
                  {SKILL_POOL.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                {errors.skill && (
                  <span className="form-error">{errors.skill}</span>
                )}
              </div>

              <div className="form-section">
                <label htmlFor="difficulty">Difficulty</label>
                <select
                  id="difficulty"
                  name="difficulty"
                  value={form.difficulty}
                  onChange={handleChange}
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-grid">
              <div className="form-section">
                <label htmlFor="xp">XP reward</label>
                <select id="xp" name="xp" value={form.xp} onChange={handleChange}>
                  {XP_OPTIONS.map((v) => (
                    <option key={v} value={v}>{v} XP</option>
                  ))}
                </select>
              </div>

              <div className="form-section">
                <label htmlFor="timeLimit">Time limit</label>
                <select
                  id="timeLimit"
                  name="timeLimit"
                  value={form.timeLimit}
                  onChange={handleChange}
                >
                  {TIME_LIMITS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-section">
              <label htmlFor="description">
                Description <span aria-hidden="true">*</span>
              </label>
              <textarea
                id="description"
                name="description"
                rows={7}
                value={form.description}
                onChange={handleChange}
                maxLength={2000}
                placeholder="Explain the challenge in detail…"
              />
              <div className="form-hint">
                <span>
                  {errors.description ? (
                    <span className="form-error">{errors.description}</span>
                  ) : (
                    "Be specific — vague challenges get ignored."
                  )}
                </span>
                <span>{form.description.length}/2000</span>
              </div>
            </div>

            {/* ---------- Tags ---------- */}
            <div className="form-section">
              <label>Tags ({tags.length}/10)</label>

              {tags.length > 0 && (
                <div className="tags-selected">
                  {tags.map((t) => (
                    <span key={t} className="tag-chip">
                      #{t}
                      <button
                        type="button"
                        onClick={() => removeTag(t)}
                        aria-label={`Remove ${t}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="tag-input-row">
                <input
                  type="text"
                  value={customTag}
                  onChange={(e) => setCustomTag(e.target.value)}
                  placeholder="Add a tag…"
                  maxLength={30}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTag(customTag);
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => addTag(customTag)}
                >
                  Add
                </Button>
              </div>

              <div className="common-tags-row">
                {COMMON_TAGS.filter((t) => !tags.includes(t)).slice(0, 12).map((t) => (
                  <button
                    key={t}
                    type="button"
                    className="starter-chip"
                    onClick={() => addTag(t)}
                  >
                    #{t}
                  </button>
                ))}
              </div>
            </div>

            {/* ---------- Public toggle (only for direct challenges) ---------- */}
            {opponent && (
              <div className="form-section">
                <label className="checkbox-field">
                  <input
                    type="checkbox"
                    name="isPublic"
                    checked={form.isPublic}
                    onChange={handleChange}
                  />
                  <span>
                    <strong>Also post publicly</strong>
                    <small>
                      Others can see and solve this challenge alongside{" "}
                      {opponent.name.split(" ")[0]}.
                    </small>
                  </span>
                </label>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={submitting}
            >
              {submitting
                ? "Posting…"
                : opponent
                ? "Send Challenge →"
                : "Publish Challenge →"}
            </Button>
          </form>

          {/* ---------- Sidebar ---------- */}
          <aside className="opponent-card">
            {opponent ? (
              <>
                <span className="card-label">CHALLENGING</span>
                <div className="opponent-avatar">{opponent.initials}</div>
                <h2>{opponent.name}</h2>
                <p>@{opponent.username} · {opponent.title}</p>
                <div className="opponent-details">
                  {opponent.qualification && <span>{opponent.qualification}</span>}
                  {opponent.field && <span>{opponent.field}</span>}
                </div>
                <div className="opponent-note">
                  <Link to="/explore" className="link-inline">
                    change opponent
                  </Link>
                </div>
              </>
            ) : (
              <>
                <span className="card-label">LIVE PREVIEW</span>
                <div className="preview-card">
                  <div className="preview-tags">
                    <span>{form.skill || "Skill"}</span>
                    <span>{form.difficulty}</span>
                  </div>
                  <h3>{form.title || "Your title here…"}</h3>
                  <p>
                    {form.description ||
                      "Description preview will appear here…"}
                  </p>
                  <div className="preview-meta">
                    <span>⚡ +{form.xp} XP</span>
                    <span>⏱ {form.timeLimit}</span>
                  </div>
                </div>
              </>
            )}
          </aside>
        </div>
      </section>
    </div>
  );
}

export default CreateChallenge;