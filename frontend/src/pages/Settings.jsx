import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import Avatar from "../components/Avatar";
import Button from "../components/Button";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { uploadAvatar } from "../utils/image";

const MAX_BIO = 240;

const SECTIONS = [
  { id: "profile", label: "Profile", icon: "👤" },
  { id: "interests", label: "Interests", icon: "💫" },
  { id: "privacy", label: "Privacy", icon: "🔒" },
  { id: "presence", label: "Presence", icon: "🟢" },
  { id: "account", label: "Account", icon: "⚙️" },
];

function Settings() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params, setParams] = useSearchParams();

  const {
    currentUser,
    updateUser,
    setAvatar,
    setBio,
    updatePrivacy,
    setOnline,
    updateInterests,
    logout,
  } = useAuth();

  const activeSection = params.get("section") || "profile";

  /* ---------- Profile form state ---------- */
  const [form, setForm] = useState({
    name: currentUser?.name || "",
    bio: currentUser?.bio || "",
    qualification: currentUser?.qualification || "",
    field: currentUser?.field || "",
    location: currentUser?.location || "",
    title: currentUser?.title || "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  /* ---------- Interests state ---------- */
  const [interestPool, setInterestPool] = useState(null);
  const [draftInterests, setDraftInterests] = useState(null);
  const [savingInterests, setSavingInterests] = useState(false);

  /* ---------- Load pool ---------- */
  useEffect(() => {
    api
      .get("/api/users/me/interests-pool")
      .then(({ pool }) => setInterestPool(pool))
      .catch(() => {});
  }, []);

  /* ---------- Sync drafts ---------- */
  useEffect(() => {
    if (!currentUser) return;
    setForm({
      name: currentUser.name || "",
      bio: currentUser.bio || "",
      qualification: currentUser.qualification || "",
      field: currentUser.field || "",
      location: currentUser.location || "",
      title: currentUser.title || "",
    });
  }, [currentUser?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!currentUser?.interests) return;
    setDraftInterests({
      music: [...(currentUser.interests.music || [])],
      gaming: [...(currentUser.interests.gaming || [])],
      coding: [...(currentUser.interests.coding || [])],
      movies: [...(currentUser.interests.movies || [])],
    });
  }, [currentUser?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const bioRemaining = useMemo(
    () => MAX_BIO - (form.bio?.length || 0),
    [form.bio],
  );

  /* ---------- Handlers ---------- */
  const goToSection = (id) => {
    const next = new URLSearchParams(params);
    next.set("section", id);
    setParams(next, { replace: true });
  };

  const handleAvatarClick = () => fileInputRef.current?.click();

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadAvatar(file);
      await setAvatar(url);
      toast.success("Profile picture updated.");
    } catch (err) {
      toast.error(err.message || "Could not upload image.");
    } finally {
      setUploading(false);
    }
  };

  const removeAvatar = async () => {
    try {
      await setAvatar(null);
      toast.info("Profile picture removed.");
    } catch (err) {
      toast.error(err.message || "Could not remove image.");
    }
  };

  const saveProfile = async (e) => {
    e?.preventDefault?.();
    if (!form.name.trim() || form.name.trim().length < 2) {
      toast.error("Name must be at least 2 characters.");
      return;
    }
    if (form.bio.length > MAX_BIO) {
      toast.error(`Bio must be under ${MAX_BIO} characters.`);
      return;
    }
    setSavingProfile(true);
    try {
      await updateUser({
        name: form.name.trim(),
        bio: form.bio.trim(),
        qualification: form.qualification.trim(),
        field: form.field.trim(),
        location: form.location.trim(),
        title: form.title.trim(),
      });
      toast.success("Profile saved.");
    } catch (err) {
      toast.error(err.message || "Could not save profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const toggleInterest = (category, item) => {
    setDraftInterests((d) => {
      const list = d?.[category] || [];
      const has = list.includes(item);
      return {
        ...d,
        [category]: has
          ? list.filter((x) => x !== item)
          : [...list, item].slice(0, 12),
      };
    });
  };

  const saveInterests = async () => {
    if (!draftInterests) return;
    setSavingInterests(true);
    try {
      await updateInterests(draftInterests);
      toast.success("Interests saved.");
    } catch (e) {
      toast.error(e.message || "Failed to save.");
    } finally {
      setSavingInterests(false);
    }
  };

  const handlePublicToggle = () => {
    updatePrivacy({ isPrivate: !currentUser.isPrivate });
  };

  const handleDmPrivacy = (value) => {
    updatePrivacy({ dmPrivacy: value });
  };

  const handleOnlineToggle = () => {
    const next = currentUser.isOnline === false ? true : false;
    setOnline(next);
    toast.success(
      next ? "You're now visible as online." : "You're now hidden.",
    );
  };

  const handleLogout = async () => {
    if (!window.confirm("Log out of StrangerArena?")) return;
    await logout();
    toast.success("Logged out.");
    navigate("/");
  };

  if (!currentUser) {
    return (
      <div className="page">
        <section className="section">
          <div className="empty-state empty-state-lg">
            <h3>You must be logged in.</h3>
            <div className="empty-actions">
              <Button to="/login" variant="primary">
                Log in
              </Button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const effectiveIsPrivate = Boolean(currentUser.isPrivate);
  const effectiveDmPrivacy = currentUser.dmPrivacy ?? "everyone";
  const effectiveIsOnline = currentUser.isOnline !== false;

  return (
    <div className="page settings-page">
      <section className="section settings-section">
        {/* ---------- Back ---------- */}
        <Link to="/profile" className="back-link">
          ← Back to profile
        </Link>

        <div className="settings-layout">
          {/* ---------- Sidebar ---------- */}
          <aside className="settings-sidebar">
            <header className="settings-sidebar-head">
              <h2>Settings</h2>
              <p>Manage your account and preferences</p>
            </header>

            <nav className="settings-nav" aria-label="Settings sections">
              {SECTIONS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`settings-nav-item ${
                    activeSection === s.id ? "active" : ""
                  }`}
                  onClick={() => goToSection(s.id)}
                >
                  <span className="settings-nav-icon" aria-hidden="true">
                    {s.icon}
                  </span>
                  <span className="settings-nav-label">{s.label}</span>
                </button>
              ))}
            </nav>
          </aside>

          {/* ---------- Main content ---------- */}
          <main className="settings-main">
            {/* ============ SECTION: PROFILE ============ */}
            {activeSection === "profile" && (
              <div className="settings-panel">
                <header className="settings-panel-head">
                  <h2>Edit profile</h2>
                  <p>Update your public information</p>
                </header>

                {/* Avatar */}
                <div className="settings-avatar-row">
                  <div className="profile-avatar-wrap">
                    <button
                      type="button"
                      className="profile-avatar-btn editable"
                      onClick={handleAvatarClick}
                      disabled={uploading}
                    >
                      <Avatar
                        src={currentUser.avatar}
                        initials={currentUser.initials}
                        alt={currentUser.name}
                        size="xl"
                        shape="square"
                      />
                      <span className="avatar-overlay">
                        {uploading ? "…" : "📷"}
                      </span>
                    </button>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="sr-only"
                    />

                    {currentUser.avatar && (
                      <button
                        type="button"
                        className="avatar-remove"
                        onClick={removeAvatar}
                        aria-label="Remove profile picture"
                      >
                        ×
                      </button>
                    )}
                  </div>

                  <div className="settings-avatar-info">
                    <strong>Profile picture</strong>
                    <span>
                      JPG or PNG. Max 5 MB. We'll resize it for you.
                    </span>
                  </div>
                </div>

                <form className="settings-form" onSubmit={saveProfile}>
                  <label className="settings-field">
                    <span>Name</span>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, name: e.target.value }))
                      }
                      maxLength={60}
                      placeholder="Your display name"
                    />
                  </label>

                  <label className="settings-field">
                    <span>Bio</span>
                    <textarea
                      rows={3}
                      value={form.bio}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, bio: e.target.value }))
                      }
                      maxLength={MAX_BIO}
                      placeholder="Tell people about yourself…"
                    />
                    <span
                      className={`settings-counter ${
                        bioRemaining < 20 ? "warn" : ""
                      }`}
                    >
                      {bioRemaining} characters left
                    </span>
                  </label>

                  <div className="settings-grid-2">
                    <label className="settings-field">
                      <span>Title</span>
                      <input
                        type="text"
                        value={form.title}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, title: e.target.value }))
                        }
                        maxLength={40}
                        placeholder="e.g. Frontend Engineer"
                      />
                    </label>

                    <label className="settings-field">
                      <span>Field</span>
                      <input
                        type="text"
                        value={form.field}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, field: e.target.value }))
                        }
                        maxLength={40}
                        placeholder="e.g. Technology"
                      />
                    </label>
                  </div>

                  <div className="settings-grid-2">
                    <label className="settings-field">
                      <span>Qualification</span>
                      <input
                        type="text"
                        value={form.qualification}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            qualification: e.target.value,
                          }))
                        }
                        maxLength={40}
                        placeholder="e.g. B.Tech CS"
                      />
                    </label>

                    <label className="settings-field">
                      <span>Location</span>
                      <input
                        type="text"
                        value={form.location}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, location: e.target.value }))
                        }
                        maxLength={60}
                        placeholder="e.g. Bengaluru, IN"
                      />
                    </label>
                  </div>

                  <div className="settings-form-actions">
                    <Button
                      type="submit"
                      variant="primary"
                      disabled={savingProfile}
                    >
                      {savingProfile ? "Saving…" : "Save changes"}
                    </Button>
                  </div>
                </form>
              </div>
            )}

            {/* ============ SECTION: INTERESTS ============ */}
            {activeSection === "interests" && (
              <div className="settings-panel">
                <header className="settings-panel-head">
                  <h2>Your interests</h2>
                  <p>
                    Pick up to <strong>12</strong> per category. More picks =
                    better Vibe Match scores.
                  </p>
                </header>

                {!interestPool ? (
                  <div className="empty-state small">
                    <h3>Loading interests…</h3>
                  </div>
                ) : (
                  <>
                    {[
                      { key: "music", label: "Music", icon: "🎵" },
                      { key: "gaming", label: "Gaming", icon: "🎮" },
                      { key: "coding", label: "Coding", icon: "💻" },
                      { key: "movies", label: "Movies", icon: "🎬" },
                    ].map((cat) => {
                      const picked = draftInterests?.[cat.key] || [];
                      return (
                        <div key={cat.key} className="interests-group">
                          <h3>
                            <span aria-hidden="true">{cat.icon}</span>{" "}
                            {cat.label}
                            <span className="interests-count">
                              {picked.length}/12
                            </span>
                          </h3>
                          <div className="interests-chips">
                            {(interestPool[cat.key] || []).map((item) => {
                              const active = picked.includes(item);
                              return (
                                <button
                                  key={item}
                                  type="button"
                                  className={`interest-chip ${
                                    active ? "active" : ""
                                  }`}
                                  onClick={() =>
                                    toggleInterest(cat.key, item)
                                  }
                                  aria-pressed={active}
                                >
                                  {active && (
                                    <span aria-hidden="true">✓</span>
                                  )}
                                  {item}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}

                    <div className="settings-form-actions">
                      <Button
                        variant="primary"
                        onClick={saveInterests}
                        disabled={savingInterests}
                      >
                        {savingInterests ? "Saving…" : "Save interests"}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* ============ SECTION: PRIVACY ============ */}
            {activeSection === "privacy" && (
              <div className="settings-panel">
                <header className="settings-panel-head">
                  <h2>Privacy</h2>
                  <p>Control who sees your profile and can reach you</p>
                </header>

                <div className="settings-toggle-row">
                  <div>
                    <strong>Public profile</strong>
                    <span>
                      Everyone can see your bio, skills, followers and
                      following.
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={!effectiveIsPrivate}
                    className={`switch ${
                      !effectiveIsPrivate ? "on" : "off"
                    }`}
                    onClick={handlePublicToggle}
                  >
                    <span className="switch-knob" />
                  </button>
                </div>

                <div className="settings-group">
                  <div className="settings-group-head">
                    <strong>Who can DM me</strong>
                    <span>Choose who can send you direct messages.</span>
                  </div>
                  <div className="privacy-options">
                    {[
                      {
                        v: "everyone",
                        label: "Everyone",
                        hint: "Anyone on StrangerArena",
                      },
                      {
                        v: "followers",
                        label: "Followers only",
                        hint: "Only people who follow you",
                      },
                      {
                        v: "nobody",
                        label: "Nobody",
                        hint: "No one can DM you",
                      },
                    ].map((opt) => {
                      const checked = effectiveDmPrivacy === opt.v;
                      return (
                        <button
                          key={opt.v}
                          type="button"
                          className={`privacy-option ${
                            checked ? "checked" : ""
                          }`}
                          onClick={() => handleDmPrivacy(opt.v)}
                          aria-pressed={checked}
                        >
                          <span
                            className={`privacy-radio ${
                              checked ? "checked" : ""
                            }`}
                            aria-hidden="true"
                          />
                          <div>
                            <strong>{opt.label}</strong>
                            <span>{opt.hint}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ============ SECTION: PRESENCE ============ */}
            {activeSection === "presence" && (
              <div className="settings-panel">
                <header className="settings-panel-head">
                  <h2>Presence</h2>
                  <p>Control how other players see your activity</p>
                </header>

                <div className="settings-toggle-row">
                  <div>
                    <strong>Show me as online</strong>
                    <span>
                      When off, other players will only see your “last seen”
                      time.
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={effectiveIsOnline}
                    className={`switch ${
                      effectiveIsOnline ? "on" : "off"
                    }`}
                    onClick={handleOnlineToggle}
                  >
                    <span className="switch-knob" />
                  </button>
                </div>
              </div>
            )}

            {/* ============ SECTION: ACCOUNT ============ */}
            {activeSection === "account" && (
              <div className="settings-panel">
                <header className="settings-panel-head">
                  <h2>Account</h2>
                  <p>Manage your StrangerArena account</p>
                </header>

                <div className="settings-info-row">
                  <span>Email</span>
                  <strong>{currentUser.email}</strong>
                </div>

                <div className="settings-info-row">
                  <span>Username</span>
                  <strong>@{currentUser.username}</strong>
                </div>

                <div className="settings-info-row">
                  <span>Member since</span>
                  <strong>
                    {currentUser.createdAt
                      ? new Date(currentUser.createdAt).toLocaleDateString()
                      : "—"}
                  </strong>
                </div>

                <div className="settings-danger-zone">
                  <h3>Danger zone</h3>
                  <p>
                    Logging out will end your current session on this device.
                  </p>
                  <Button
                    variant="secondary"
                    onClick={handleLogout}
                    className="settings-logout-btn"
                  >
                    ↪ Log out
                  </Button>
                </div>
              </div>
            )}
          </main>
        </div>
      </section>
    </div>
  );
}

export default Settings;