import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

/* ------------------------------------------------------------------
   Data
------------------------------------------------------------------ */

const FEATURES = [
  {
    icon: "🎯",
    title: "Level-matched opponents",
    text: "Get paired with people at your exact skill level — not too easy, not too hard.",
  },
  {
    icon: "⚡",
    title: "Real XP progression",
    text: "Every challenge you win levels you up, unlocks skills, and boosts your reputation.",
  },
  {
    icon: "📍",
    title: "Nearby players",
    text: "Use your location to find challengers close to you and settle scores face-to-face.",
  },
  {
    icon: "💬",
    title: "Chat unlocks on accept",
    text: "No spam. Conversations open only when a challenge request is accepted.",
  },
];

const STEPS = [
  { n: "01", icon: "🔎", title: "Find your match", text: "Browse players by skill, level, and distance." },
  { n: "02", icon: "⚔️", title: "Send a challenge", text: "Pick a skill and set the stakes — XP, difficulty, time limit." },
  { n: "03", icon: "🧩", title: "Solve it", text: "Both sides submit their answer before the timer ends." },
  { n: "04", icon: "🏆", title: "Claim victory", text: "Win XP, level up, and climb the leaderboard." },
];

const TESTIMONIALS = [
  {
    quote: "Finally a place where I get challenged at my level. My React skills grew 2× in a month.",
    name: "Alex K.",
    role: "Frontend Dev · Lv. 7",
    initials: "AK",
  },
  {
    quote: "The location match is genius. I found three DSA grinders in my city within 10 minutes.",
    name: "Rahul S.",
    role: "Backend Dev · Lv. 9",
    initials: "RS",
  },
  {
    quote: "I love that chat unlocks only after accepting. No random DMs, just real challengers.",
    name: "Emma W.",
    role: "Data Scientist · Lv. 6",
    initials: "EW",
  },
];

/* ------------------------------------------------------------------
   Helper: 3D tilt-on-hover hook
------------------------------------------------------------------ */

function useTilt({ max = 8, scale = 1.02 } = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;

    const handleMove = (e) => {
      const rect = el.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;

      const rx = (0.5 - y) * max * 2;
      const ry = (x - 0.5) * max * 2;

      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
        el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
        el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
        el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
        el.style.setProperty("--scale", scale);
      });
    };

    const handleLeave = () => {
      cancelAnimationFrame(raf);
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
      el.style.setProperty("--scale", 1);
    };

    el.addEventListener("mousemove", handleMove);
    el.addEventListener("mouseleave", handleLeave);

    return () => {
      el.removeEventListener("mousemove", handleMove);
      el.removeEventListener("mouseleave", handleLeave);
      cancelAnimationFrame(raf);
    };
  }, [max, scale]);

  return ref;
}

/* ------------------------------------------------------------------
   Landing
------------------------------------------------------------------ */

function Landing() {
  const { isAuthenticated, currentUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const heroCardRef = useTilt({ max: 6, scale: 1.02 });

  return (
    <div className="landing">
      {/* ---------- Ambient background layers ---------- */}
      <div className="landing-bg" aria-hidden="true">
        <div className="landing-bg-orb orb-1" />
        <div className="landing-bg-orb orb-2" />
        <div className="landing-bg-orb orb-3" />
        <div className="landing-bg-grid" />
      </div>

      {/* ---------- Nav ---------- */}
      <header className={`landing-nav ${scrolled ? "scrolled" : ""}`}>
        <div className="landing-nav-inner">
          <Link to="/" className="brand">
            <span className="brand-mark" aria-hidden="true">SA</span>
            <span className="brand-text">
              Stranger<span>Arena</span>
            </span>
          </Link>

          <nav className="landing-links" aria-label="Landing navigation">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#stories">Stories</a>
          </nav>

          <div className="landing-actions">
            <button
              type="button"
              className="theme-button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? "☀️" : "🌙"}
            </button>

            {isAuthenticated ? (
              <>
                <span className="landing-hello">
                  Hi, {currentUser?.name?.split(" ")[0] || "Challenger"}
                </span>
                <Link to="/arena" className="btn btn-primary btn-sm">
                  Go to Arena →
                </Link>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary btn-sm">
                  Log in
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ---------- Hero ---------- */}
      <section className="landing-hero">
        <div className="landing-hero-inner">
          <div className="landing-hero-left">
            <span className="landing-badge">
              <span className="landing-badge-dot" aria-hidden="true" />
              THE SOCIAL SKILL CHALLENGE ARENA
            </span>

            <h1 className="landing-title">
              Challenge strangers.
              <br />
              Prove what you know.
            </h1>

            <p className="landing-sub">
              Give challenges. Solve challenges. Earn XP and build real
              reputation by testing your skills against people at your level.
            </p>

            <div className="landing-cta-row">
              {isAuthenticated ? (
                <>
                  <Link to="/arena" className="btn btn-primary btn-lg">
                    Enter the Arena →
                  </Link>
                  <Link to="/dashboard" className="btn btn-secondary btn-lg">
                    Open Dashboard
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/register" className="btn btn-primary btn-lg">
                    Create free account →
                  </Link>
                  <Link to="/login" className="btn btn-secondary btn-lg">
                    I already have one
                  </Link>
                </>
              )}
            </div>

            <ul className="landing-trust">
              <li><span aria-hidden="true">✓</span> No credit card</li>
              <li><span aria-hidden="true">✓</span> Skill-matched pairing</li>
              <li><span aria-hidden="true">✓</span> Real XP & levels</li>
            </ul>
          </div>

          <div className="landing-hero-right">
            <div className="landing-glow" aria-hidden="true" />

            <div className="landing-card" ref={heroCardRef}>
              <div className="landing-card-inner">
                <div className="landing-card-head">
                  <span>LIVE MATCH</span>
                  <span className="live-dot">● LIVE</span>
                </div>

                <div className="landing-card-vs">
                  <div className="player">
                    <div className="avatar">JR</div>
                    <strong>Jay</strong>
                    <span>React · Lv. 8</span>
                  </div>
                  <div className="vs">VS</div>
                  <div className="player">
                    <div className="avatar second">AK</div>
                    <strong>Alex</strong>
                    <span>React · Lv. 7</span>
                  </div>
                </div>

                <div className="landing-card-challenge">
                  <span>React · Hard</span>
                  <h3>Build a responsive dashboard</h3>
                  <div>
                    <span>⚡ +250 XP</span>
                    <span>⏱ 24 hours</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="float-pill float-1">+250 XP</div>
            <div className="float-pill float-2">LEVEL UP 🚀</div>
          </div>
        </div>

        {/* Stats strip */}
        <div className="landing-stats">
          <div>
            <strong>12K+</strong>
            <span>Challenges completed</span>
          </div>
          <div>
            <strong>8K+</strong>
            <span>Skills tested</span>
          </div>
          <div>
            <strong>25K+</strong>
            <span>Arena participants</span>
          </div>
          <div>
            <strong>3.2K+</strong>
            <span>Badges earned</span>
          </div>
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section className="landing-section" id="features">
        <div className="landing-section-head">
          <span className="eyebrow">WHY STRANGERARENA</span>
          <h2>Built for people who actually want to be tested.</h2>
          <p>
            Everything is designed around one thing: finding an opponent who
            matches your level, and beating them.
          </p>
        </div>

        <div className="features-grid">
          {FEATURES.map((f) => (
            <article key={f.title} className="feature-card">
              <div className="feature-card-inner">
                <div className="feature-icon" aria-hidden="true">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section className="landing-section" id="how">
        <div className="landing-section-head">
          <span className="eyebrow">HOW IT WORKS</span>
          <h2>Four steps. No fluff.</h2>
          <p>From stranger to rival in less than a minute.</p>
        </div>

        <ol className="how-grid">
          {STEPS.map((s) => (
            <li key={s.n} className="how-card">
              <span className="how-number">{s.n}</span>
              <div className="how-icon" aria-hidden="true">{s.icon}</div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Testimonials ---------- */}
      <section className="landing-section" id="stories">
        <div className="landing-section-head">
          <span className="eyebrow">STORIES FROM THE ARENA</span>
          <h2>Real players. Real progress.</h2>
        </div>

        <div className="stories-grid">
          {TESTIMONIALS.map((t) => (
            <blockquote key={t.name} className="story-card">
              <p className="story-quote">"{t.quote}"</p>
              <footer className="story-foot">
                <div className="story-avatar">{t.initials}</div>
                <div>
                  <strong>{t.name}</strong>
                  <span>{t.role}</span>
                </div>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* ---------- Final CTA ---------- */}
      <section className="landing-cta">
        <div className="landing-cta-inner">
          <h2>
            {isAuthenticated
              ? "Back to the arena?"
              : "Ready to prove yourself?"}
          </h2>
          <p>
            {isAuthenticated
              ? "Your rivals are waiting. Jump right back in."
              : "Join 25,000+ players already battling in the arena."}
          </p>
          <div className="landing-cta-row center">
            {isAuthenticated ? (
              <>
                <Link to="/arena" className="btn btn-primary btn-lg">
                  Enter Arena →
                </Link>
                <Link to="/dashboard" className="btn btn-secondary btn-lg">
                  Dashboard
                </Link>
              </>
            ) : (
              <>
                <Link to="/register" className="btn btn-primary btn-lg">
                  Create free account →
                </Link>
                <Link to="/login" className="btn btn-secondary btn-lg">
                  Log in
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">SA</span>
            <span className="brand-text">
              Stranger<span>Arena</span>
            </span>
          </div>
          <p>© {new Date().getFullYear()} StrangerArena. Prove what you know.</p>
        </div>
      </footer>
    </div>
  );
}

export default Landing;