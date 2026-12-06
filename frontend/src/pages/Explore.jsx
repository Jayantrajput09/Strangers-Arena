import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import Avatar from "../components/Avatar";
import Button from "../components/Button";
import SectionHeading from "../components/SectionHeading";
import ChallengePost from "../components/ChallengePost";
import { useUser } from "../context/UserContext";
import { useSocial } from "../context/SocialContext";
import { useChallenges } from "../context/ChallengesContext";
import { useToast } from "../context/ToastContext";
import { SKILL_POOL, matchScore } from "../data/mockData";

const SORT_OPTIONS = [
  { value: "relevance", label: "Best match" },
  { value: "level-asc", label: "Level: low → high" },
  { value: "level-desc", label: "Level: high → low" },
  { value: "reputation", label: "Highest reputation" },
];

function Explore() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useUser();
  const { allUsers, isFollowing, toggleFollow } = useSocial();
  const { publicChallenges, toggleLike, hasLiked } = useChallenges();

  const [tab, setTab] = useState("challenges");
  const [query, setQuery] = useState("");
  const [skillFilter, setSkillFilter] = useState("all");
  const [sortBy, setSortBy] = useState("relevance");

  const q = query.trim().toLowerCase();

  /* ---------- Public challenges ---------- */
  const visibleChallenges = useMemo(() => {
    return publicChallenges.filter((c) => {
      if (skillFilter !== "all" && c.skill !== skillFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.skill.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.creatorName.toLowerCase().includes(q)
      );
    });
  }, [publicChallenges, q, skillFilter]);

  /* ---------- People ---------- */
  const visiblePeople = useMemo(() => {
    const scored = allUsers
      .filter((p) => {
        if (skillFilter !== "all") {
          const hasSkill = (p.skills || []).some((s) => s.name === skillFilter);
          if (!hasSkill) return false;
        }
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.username.toLowerCase().includes(q) ||
          (p.field || "").toLowerCase().includes(q) ||
          (p.skills || []).some((s) => s.name.toLowerCase().includes(q))
        );
      })
      .map((p) => ({ ...p, matchScore: matchScore(user, p) }));

    switch (sortBy) {
      case "level-asc":
        return scored.sort((a, b) => (a.level ?? 1) - (b.level ?? 1));
      case "level-desc":
        return scored.sort((b, a) => (a.level ?? 1) - (b.level ?? 1));
      case "reputation":
        return scored.sort(
          (a, b) => (b.reputation ?? 0) - (a.reputation ?? 0),
        );
      case "relevance":
      default:
        return scored.sort((a, b) => b.matchScore - a.matchScore);
    }
  }, [allUsers, q, skillFilter, sortBy, user]);

  const handleChallenge = (person) => {
    if (person.id === user.id) {
      toast.error("You can't challenge yourself.");
      return;
    }
    navigate(`/create?opponent=${person.id}`);
  };

  const handleFollow = (person) => {
    const wasFollowing = isFollowing(person.id);
    toggleFollow(person.id);
    toast.success(
      wasFollowing ? `Unfollowed ${person.name}` : `Following ${person.name}`,
    );
  };

  return (
    <div className="page explore-page">
      <section className="section">
        <SectionHeading
          eyebrow="EXPLORE"
          title="Find your next matchup."
          description="Challenges from the community and players you can follow."
        />

        <div className="explore-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "challenges"}
            className={tab === "challenges" ? "active" : ""}
            onClick={() => setTab("challenges")}
          >
            Challenges ({visibleChallenges.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "people"}
            className={tab === "people" ? "active" : ""}
            onClick={() => setTab("people")}
          >
            People ({visiblePeople.length})
          </button>
        </div>

        <div className="explore-controls">
          <input
            type="search"
            placeholder="Search challenges, players, skills…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search"
          />

          <select
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
            aria-label="Filter by skill"
          >
            <option value="all">All skills</option>
            {SKILL_POOL.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {tab === "people" && (
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort people"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          )}
        </div>

        {tab === "challenges" ? (
          visibleChallenges.length ? (
            <div className="challenge-feed">
              {visibleChallenges.map((c) => (
                <ChallengePost
                  key={c.id}
                  challenge={c}
                  liked={hasLiked(c)}
                  onLike={() => toggleLike(c.id)}
                  onOpen={() => navigate(`/challenge/${c.id}`)}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state empty-state-lg">
              <h3>No public challenges yet.</h3>
              <p>Be the first to post one!</p>
              <div className="empty-actions">
                <Button to="/create" variant="primary">
                  + Create Challenge
                </Button>
              </div>
            </div>
          )
        ) : visiblePeople.length ? (
          <div className="people-grid">
            {visiblePeople.map((p) => {
              const following = isFollowing(p.id);
              return (
                <article key={p.id} className="person-card">
                  <header className="person-header">
                    <Avatar
                      src={p.avatar}
                      initials={p.initials}
                      alt={p.name}
                      size="md"
                      shape="square"
                    />
                    <div>
                      <h3>{p.name}</h3>
                      <p>
                        @{p.username} · {p.title}
                      </p>
                    </div>
                    <span className="person-level">Lv. {p.level ?? 1}</span>
                  </header>

                  {p.bio && <p className="person-bio">{p.bio}</p>}

                  <div className="person-info">
                    {p.qualification && <span>{p.qualification}</span>}
                    {p.field && <span>{p.field}</span>}
                  </div>

                  {(p.skills || []).length > 0 && (
                    <div className="person-skills">
                      {p.skills.slice(0, 4).map((skill) => (
                        <span key={skill.name}>
                          {skill.name} · Lv.{skill.level}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="person-match">
                    <span>Match</span>
                    <div className="match-bar">
                      <div style={{ width: `${p.matchScore}%` }} />
                    </div>
                    <strong>{p.matchScore}%</strong>
                  </div>

                  <div className="person-actions">
                    <button
                      type="button"
                      className={`follow-btn ${following ? "following" : ""}`}
                      onClick={() => handleFollow(p)}
                    >
                      {following ? "Following" : "Follow"}
                    </button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleChallenge(p)}
                    >
                      Challenge →
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state empty-state-lg">
            <h3>No players found</h3>
            <p>Try a different search or filter.</p>
          </div>
        )}
      </section>
    </div>
  );
}

export default Explore;