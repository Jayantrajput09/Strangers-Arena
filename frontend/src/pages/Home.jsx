import { Link } from "react-router-dom";

import Button from "../components/Button";
import SectionHeading from "../components/SectionHeading";
import StatCard from "../components/StatCard";
import { useUser } from "../context/UserContext";
import { TASK_TEMPLATES } from "../data/mockData";

const STATS = [
  { icon: "⚔️", value: "12K+", label: "Challenges completed" },
  { icon: "🧠", value: "8K+", label: "Skills tested" },
  { icon: "🌎", value: "25K+", label: "Arena participants" },
  { icon: "🏆", value: "3.2K+", label: "Badges earned" },
];

const STEPS = [
  {
    icon: "🔎",
    title: "Find your match",
    text: "Discover people based on qualification, field, skills and experience.",
    to: "/find-match",
    cta: "Find nearby players →",
  },
  {
    icon: "⚔️",
    title: "Challenge them",
    text: "Create a challenge and send it to someone who matches your skill level.",
    to: "/create",
    cta: "Create a challenge →",
  },
  {
    icon: "🧩",
    title: "Crack the challenge",
    text: "Solve challenges from other people and submit your solution.",
    to: "/challenges",
    cta: "View your challenges →",
  },
  {
    icon: "🚀",
    title: "Level up",
    text: "Earn XP, unlock skills, collect badges and increase your reputation.",
    to: "/dashboard",
    cta: "Open dashboard →",
  },
];

const CATEGORIES = [
  { icon: "💻", title: "Technology", text: "React, Python, Java, AI, DSA & more" },
  { icon: "📐", title: "Mathematics", text: "Algebra, calculus, reasoning & logic" },
  { icon: "🔬", title: "Science", text: "Physics, chemistry, biology & more" },
  { icon: "📚", title: "Academics", text: "School, college & competitive skills" },
  { icon: "🎨", title: "Creative", text: "Design, writing, video & creativity" },
  { icon: "🧠", title: "Logic", text: "Puzzles, reasoning & problem solving" },
];

const DIFFICULTY_CLASS = {
  Easy: "diff-easy",
  Medium: "diff-medium",
  Hard: "diff-hard",
  Expert: "diff-expert",
};

function Home() {
  const { user } = useUser();

  /* Show 3 quick templates as "popular challenges" */
  const popularTemplates = TASK_TEMPLATES.slice(0, 3);

  return (
    <div className="home-page">
      {/* HERO */}
      <section className="hero">
        <div className="hero-content">
          <div className="hero-badge">⚡ THE SOCIAL SKILL CHALLENGE ARENA</div>

          <h1>
            Challenge strangers.
            <span> Prove what you know.</span>
          </h1>

          <p>
            Give challenges, solve challenges, earn XP and build your
            reputation by testing your skills against people from around the
            world.
          </p>

          <div className="hero-actions">
            <Button to="/find-match">Find Your Match →</Button>
            <Button to="/create" variant="secondary">
              Create a Challenge
            </Button>
          </div>

          <div className="hero-trust">
            <span>✓ Skill-based matching</span>
            <span>✓ XP progression</span>
            <span>✓ Community challenges</span>
          </div>
        </div>

        <div className="hero-arena">
          <div className="arena-glow" aria-hidden="true" />

          <div className="arena-card">
            <div className="arena-card-header">
              <span>LIVE CHALLENGE</span>
              <span className="live-dot">● LIVE</span>
            </div>

            <div className="arena-vs">
              <div className="player">
                <div className="avatar">JR</div>
                <strong>{user?.name?.split(" ")[0] || "You"}</strong>
                <span>Lv. {user?.level ?? 1}</span>
              </div>

              <div className="vs">VS</div>

              <div className="player">
                <div className="avatar second">AK</div>
                <strong>Alex</strong>
                <span>React • Lv. 7</span>
              </div>
            </div>

            <div className="arena-challenge">
              <span>React</span>
              <h3>Build a responsive dashboard</h3>
              <div>
                <span>⚡ +250 XP</span>
                <span>🔥 Hard</span>
              </div>
            </div>
          </div>

          <div className="floating-xp">+250 XP</div>
          <div className="floating-level">LEVEL UP 🚀</div>
        </div>
      </section>

      {/* STATS */}
      <section className="stats-section">
        {STATS.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </section>

      {/* HOW IT WORKS */}
      <section className="section">
        <SectionHeading
          eyebrow="HOW IT WORKS"
          title="The arena is simple."
          description="Challenge people around your level, solve problems and grow together."
        />

        <div className="steps">
          {STEPS.map((step, index) => (
            <Link key={step.title} to={step.to} className="step-card">
              <span className="step-number">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="step-icon" aria-hidden="true">
                {step.icon}
              </div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
              <span className="step-cta">{step.cta}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="section">
        <SectionHeading
          eyebrow="EXPLORE"
          title="Every skill has an arena."
          description="Technology is only the beginning."
        />

        <div className="category-grid">
          {CATEGORIES.map((category) => (
            <Link
              key={category.title}
              to="/explore"
              className="category-card"
            >
              <span aria-hidden="true">{category.icon}</span>
              <h3>{category.title}</h3>
              <p>{category.text}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* POPULAR CHALLENGES (quick templates) */}
      <section className="section">
        <div className="section-row">
          <SectionHeading
            eyebrow="POPULAR RIGHT NOW"
            title="Enter a challenge."
            description="Quick challenges you can send to anyone in the arena."
          />
          <Link to="/explore" className="view-all">
            View all →
          </Link>
        </div>

        <div className="challenge-grid">
          {popularTemplates.map((c) => (
            <article key={c.id} className="challenge-card">
              <header className="challenge-card-head">
                <span className="challenge-icon" aria-hidden="true">⚔️</span>
                <span className="challenge-category">{c.skill}</span>
              </header>

              <h3 className="challenge-title">{c.title}</h3>
              <p className="challenge-description">{c.description}</p>

              <footer className="challenge-card-foot">
                <span
                  className={`challenge-difficulty ${
                    DIFFICULTY_CLASS[c.difficulty] ?? "diff-medium"
                  }`}
                >
                  {c.difficulty}
                </span>
                <span className="challenge-xp">⚡ +{c.xp} XP</span>
                <span className="challenge-creator">⏱ {c.timeLimit}</span>
              </footer>
            </article>
          ))}
        </div>
      </section>

      {/* PROGRESSION */}
      <section className="progress-section">
        <div className="progress-content">
          <span className="eyebrow">YOUR PROGRESSION</span>

          <h2>
            Every challenge makes<span> you stronger.</span>
          </h2>

          <p>
            Your profile evolves as you participate. Improve individual skills
            while building your overall Arena level and reputation.
          </p>

          <div className="progress-points">
            <div>
              <strong>⚡ XP</strong>
              <span>Earn XP from solving challenges</span>
            </div>
            <div>
              <strong>🧠 Skills</strong>
              <span>Grow individual skill levels</span>
            </div>
            <div>
              <strong>🏆 Badges</strong>
              <span>Unlock achievements</span>
            </div>
          </div>
        </div>

        <div className="level-card">
          <div className="level-top">
            <span>Your current level</span>
            <strong>{String(user?.level ?? 1).padStart(2, "0")}</strong>
          </div>

          <div className="level-name">{user?.title || "New Challenger"}</div>

          <div className="xp-bar">
            <div
              style={{
                width: `${Math.min(
                  100,
                  Math.round(
                    ((user?.xp ?? 0) / (user?.nextLevelXp ?? 500)) * 100,
                  ),
                )}%`,
              }}
            />
          </div>

          <div className="xp-label">
            <span>{(user?.xp ?? 0).toLocaleString()} XP</span>
            <span>{(user?.nextLevelXp ?? 500).toLocaleString()} XP</span>
          </div>

          <div className="skills-mini">
            {(user?.skills || []).length === 0 ? (
              <div>
                <span>No skills yet</span>
                <strong>0%</strong>
              </div>
            ) : (
              user.skills.slice(0, 3).map((s) => (
                <div key={s.name}>
                  <span>{s.name}</span>
                  <strong>{s.level}%</strong>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <div className="cta-inner">
          <span className="eyebrow">READY?</span>
          <h2>Your next challenge is waiting.</h2>
          <p>Stop only learning. Start proving what you know.</p>
          <Button to="/find-match">Find Your Match →</Button>
        </div>
      </section>
    </div>
  );
}

export default Home;