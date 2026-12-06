import { Link } from "react-router-dom";

const DIFFICULTY_CLASS = {
  Easy: "diff-easy",
  Medium: "diff-medium",
  Hard: "diff-hard",
  Expert: "diff-expert",
};

function ChallengeCard({
  id,
  icon = "⚔️",
  category,
  title,
  difficulty = "Medium",
  xp = "100",
  creator,
}) {
  const difficultyClass = DIFFICULTY_CLASS[difficulty] ?? "diff-medium";

  return (
    <Link to={id ? `/challenge/${id}` : "/explore"} className="challenge-card">
      <header className="challenge-card-head">
        <span className="challenge-icon" aria-hidden="true">{icon}</span>
        <span className="challenge-category">{category}</span>
      </header>

      <h3 className="challenge-title">{title}</h3>

      <footer className="challenge-card-foot">
        <span className={`challenge-difficulty ${difficultyClass}`}>
          {difficulty}
        </span>
        <span className="challenge-xp">⚡ +{xp} XP</span>
        {creator ? (
          <span className="challenge-creator">by {creator}</span>
        ) : null}
      </footer>
    </Link>
  );
}

export default ChallengeCard;