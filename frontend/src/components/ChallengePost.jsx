import { Link, useNavigate } from "react-router-dom";
import Avatar from "./Avatar";

function timeAgo(iso) {
  if (!iso) return "just now";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return `${Math.floor(days / 7)}w`;
}

const DIFFICULTY_COLOR = {
  Easy: "#22c55e",
  Medium: "#eab308",
  Hard: "#f97316",
  Expert: "#ef4444",
};

function ChallengePost({
  challenge,
  liked = false,
  onLike,
  isOwner = false,
  onDelete,
}) {
  const navigate = useNavigate();

  const {
    id,
    creatorId,
    creatorName,
    creatorUsername,
    creatorInitials,
    creatorAvatar,
    title,
    description,
    skill,
    difficulty,
    xp,
    timeLimit,
    status,
    createdAt,
    targetUserName,
    targetUserId,
    targetUserInitials,
    targetUserAvatar,
    likeCount = 0,
    comments = [],
    isPublic,
  } = challenge;

  const statusLabel = {
    open: "Open",
    pending: "Pending",
    active: "Active",
    submitted: "Submitted",
    completed: "Completed",
    rejected: "Rejected",
    expired: "Expired",
  }[status] || status;

  return (
    <article className="ig-post">
      {/* ---------- Header ---------- */}
      <header className="ig-post-head">
        <Link to={`/profile?user=${creatorId}`} className="ig-post-author">
          <div className="ig-avatar-ring">
            <Avatar
              src={creatorAvatar}
              initials={creatorInitials || "??"}
              alt={creatorName}
              size="sm"
              shape="round"
            />
          </div>
          <div className="ig-post-author-info">
            <strong>{creatorUsername || creatorName || "user"}</strong>
            <span>
              {skill} · {timeAgo(createdAt)}
            </span>
          </div>
        </Link>

        <div className="ig-post-head-right">
          <span className={`ig-post-status status-${status}`}>
            {statusLabel}
          </span>

          {isOwner && onDelete && (
            <button
              type="button"
              className="ig-post-more"
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm("Delete this challenge?")) onDelete();
              }}
              aria-label="Delete"
              title="Delete"
            >
              ⋯
            </button>
          )}
        </div>
      </header>

      {/* ---------- Content ---------- */}
      <div
        className="ig-post-media"
        onClick={() => navigate(`/challenge/${id}`)}
        role="button"
        tabIndex={0}
      >
        <div className="ig-media-inner">
          <div className="ig-media-tags">
            <span className="ig-media-skill">{skill}</span>
            <span
              className="ig-media-difficulty"
              style={{ color: DIFFICULTY_COLOR[difficulty] || "#eab308" }}
            >
              {difficulty}
            </span>
          </div>

          <h2 className="ig-media-title">{title}</h2>
          <p className="ig-media-desc">{description}</p>

          {targetUserName && (
            <div className="ig-media-target">
              <span>Direct to</span>
              <Avatar
                src={targetUserAvatar}
                initials={targetUserInitials || "??"}
                alt={targetUserName}
                size="xs"
                shape="round"
              />
              <strong>{targetUserName}</strong>
            </div>
          )}

          <div className="ig-media-meta">
            <span>⚡ +{xp} XP</span>
            <span>⏱ {timeLimit}</span>
            {isPublic && <span>🌐</span>}
          </div>
        </div>
      </div>

      {/* ---------- Actions ---------- */}
      <div className="ig-post-actions">
        <button
          type="button"
          className={`ig-action-btn ${liked ? "liked" : ""}`}
          onClick={onLike}
          aria-label={liked ? "Unlike" : "Like"}
        >
          <svg viewBox="0 0 24 24" width="22" height="22">
            <path
              d="M12 21s-7.5-4.6-9.4-9.3C1 8.2 3.5 4.5 7.5 4.5c2.3 0 4 1.3 4.5 2.5.5-1.2 2.2-2.5 4.5-2.5 4 0 6.5 3.7 4.9 7.2C19.5 16.4 12 21 12 21z"
              fill={liked ? "#ed4956" : "none"}
              stroke={liked ? "#ed4956" : "currentColor"}
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <button
          type="button"
          className="ig-action-btn"
          onClick={() => navigate(`/challenge/${id}`)}
          aria-label="Comments"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z" strokeLinejoin="round" />
          </svg>
        </button>

        <button
          type="button"
          className="ig-action-btn"
          onClick={() => {
            const url = `${window.location.origin}/challenge/${id}`;
            navigator.clipboard?.writeText(url);
          }}
          aria-label="Share"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" strokeLinejoin="round" />
          </svg>
        </button>

        <div className="ig-post-actions-right">
          <span className="ig-likes-inline">
            {likeCount > 0 && `${likeCount.toLocaleString()} like${likeCount === 1 ? "" : "s"}`}
          </span>
        </div>
      </div>

      {/* ---------- Likes + Caption ---------- */}
      <div className="ig-post-body">
        <p className="ig-caption">
          <Link
            to={`/profile?user=${creatorId}`}
            className="ig-caption-user"
          >
            {creatorUsername || creatorName}
          </Link>{" "}
          <span className="ig-caption-text">{title}</span>
        </p>

        {comments.length > 0 && (
          <button
            type="button"
            className="ig-view-comments"
            onClick={() => navigate(`/challenge/${id}`)}
          >
            View all {comments.length} comment{comments.length === 1 ? "" : "s"}
          </button>
        )}

        <span className="ig-post-time">{timeAgo(createdAt)}</span>
      </div>
    </article>
  );
}

export default ChallengePost;