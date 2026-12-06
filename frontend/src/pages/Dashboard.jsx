import { Link } from "react-router-dom";

import { useUser } from "../context/UserContext";
import SectionHeading from "../components/SectionHeading";
import StatCard from "../components/StatCard";
import ChallengeCard from "../components/ChallengeCard";

const RECENT_ACTIVITY = [
  { id: 1, type: "win", label: "Won a React challenge vs. Alex", xp: 250, time: "2h ago" },
  { id: 2, type: "created", label: "Created “Build a REST API in Go”", xp: 40, time: "6h ago" },
  { id: 3, type: "solved", label: "Solved DSA: Sliding Window", xp: 120, time: "1d ago" },
  { id: 4, type: "lost", label: "Lost a Python challenge vs. Rahul", xp: 0, time: "2d ago" },
];

const RECOMMENDED = [
  { id: "c_101", icon: "⚛️", category: "React", title: "Build a responsive dashboard", difficulty: "Hard", xp: "250", creator: "Alex" },
  { id: "c_102", icon: "🐍", category: "Python", title: "Solve this algorithm challenge", difficulty: "Medium", xp: "150", creator: "Rahul" },
  { id: "c_103", icon: "📐", category: "Mathematics", title: "Can you crack this puzzle?", difficulty: "Hard", xp: "200", creator: "Emma" },
];

function Dashboard() {
  const { user } = useUser();

  /* ---------- Defensive: user not yet loaded / not logged in ---------- */
  if (!user) {
    return (
      <div className="page dashboard-page">
        <section className="section">
          <div className="empty-state empty-state-lg">
            <h3>Loading your dashboard…</h3>
            <p>
              If this message persists, please log out and log back in.
            </p>
            <div className="empty-actions">
              <Link to="/login" className="btn btn-primary">
                Go to login
              </Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  /* ---------- Safe field reads with defaults ---------- */
  const level = user.level ?? 1;
  const xp = user.xp ?? 0;
  const nextLevelXp = user.nextLevelXp ?? 500;
  const title = user.title ?? "New Challenger";
  const streak = user.streak ?? 0;
  const name = user.name ?? "Challenger";
  const skills = Array.isArray(user.skills) ? user.skills : [];
  const stats = user.stats ?? { solved: 0, created: 0, won: 0, lost: 0 };

  const xpPercent = nextLevelXp
    ? Math.min(100, Math.round((xp / nextLevelXp) * 100))
    : 0;

  return (
    <div className="page dashboard-page">
      <section className="section">
        <div className="section-row">
          <SectionHeading
            eyebrow="DASHBOARD"
            title={`Welcome back, ${name}.`}
            description="Track your XP, skills, challenges and personal growth."
          />

          <div className="dashboard-actions">
            <Link to="/create" className="btn btn-primary btn-sm">
              New Challenge
            </Link>
            <Link to="/explore" className="btn btn-secondary btn-sm">
              Explore Arena
            </Link>
          </div>
        </div>

        {/* Level Card */}
        <div className="dashboard-grid">
          <article className="level-card">
            <div className="level-top">
              <span>Your current level</span>
              <strong>{String(level).padStart(2, "0")}</strong>
            </div>

            <div className="level-name">{title}</div>

            <div
              className="xp-bar"
              role="progressbar"
              aria-valuenow={xpPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div style={{ width: `${xpPercent}%` }} />
            </div>

            <div className="xp-label">
              <span>{xp.toLocaleString()} XP</span>
              <span>{nextLevelXp.toLocaleString()} XP</span>
            </div>

            <div className="skills-mini">
              {skills.length === 0 ? (
                <div>
                  <span>No skills yet</span>
                  <strong>0%</strong>
                </div>
              ) : (
                skills.map((skill) => (
                  <div key={skill.name}>
                    <span>{skill.name}</span>
                    <strong>{skill.level}%</strong>
                  </div>
                ))
              )}
            </div>
          </article>

          <div className="dashboard-stats">
            <StatCard icon="⚔️" value={stats.solved} label="Challenges solved" />
            <StatCard icon="🎯" value={stats.created} label="Challenges created" />
            <StatCard icon="🏆" value={stats.won} label="Wins" />
            <StatCard icon="🔥" value={`${streak}d`} label="Current streak" />
          </div>
        </div>
      </section>

      {/* Activity + Recommended */}
      <section className="section">
        <div className="dashboard-columns">
          <div>
            <SectionHeading
              eyebrow="RECENT"
              title="Your activity"
              description="What you've been up to in the arena."
            />

            <ul className="activity-list">
              {RECENT_ACTIVITY.map((item) => (
                <li
                  key={item.id}
                  className={`activity-item activity-${item.type}`}
                >
                  <span className="activity-dot" aria-hidden="true" />
                  <div className="activity-body">
                    <strong className="activity-label">{item.label}</strong>
                    <span className="activity-time">{item.time}</span>
                  </div>
                  {item.xp > 0 ? (
                    <span className="activity-xp">+{item.xp} XP</span>
                  ) : (
                    <span className="activity-xp muted">—</span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <SectionHeading
              eyebrow="FOR YOU"
              title="Recommended challenges"
              description="Picked to match your skill level."
            />

            <div className="challenge-grid challenge-grid-compact">
              {RECOMMENDED.map((challenge) => (
                <ChallengeCard key={challenge.id} {...challenge} />
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;