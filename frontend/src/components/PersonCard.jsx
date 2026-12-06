import { Link } from "react-router-dom";

function PersonCard({ person }) {
  return (
    <article className="person-card">
      <div className="person-header">
        <div className="person-avatar">
          {person.profilePhoto ? (
            <img src={person.profilePhoto} alt={person.name} />
          ) : (
            person.name.charAt(0).toUpperCase()
          )}
        </div>

        <div>
          <h3>{person.name}</h3>
          <p>@{person.username}</p>
        </div>

        <span className="person-level">
          Lv. {person.level}
        </span>
      </div>

      <div className="person-info">
        <span>{person.qualification}</span>
        <span>{person.field}</span>
      </div>

      <p className="person-bio">{person.bio}</p>

      <div className="person-skills">
        {person.skills.map((skill) => (
          <span key={skill.name}>
            {skill.name} · Lv.{skill.level}
          </span>
        ))}
      </div>

      <div className="person-stats">
        <span>⚡ {person.xp} XP</span>
        <span>⭐ {person.reputation}</span>
      </div>

      <div className="person-actions">
        <Link
          to={`/profile/${person.id}`}
          className="btn btn-secondary"
        >
          View Profile
        </Link>

        <Link
          to={`/create?opponent=${person.id}`}
          className="btn btn-primary"
        >
          Challenge
        </Link>
      </div>
    </article>
  );
}

export default PersonCard;