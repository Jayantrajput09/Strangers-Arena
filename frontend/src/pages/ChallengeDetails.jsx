import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import Avatar from "../components/Avatar";
import Button from "../components/Button";
import PostMenu from "../components/PostMenu";
import { useAuth } from "../context/AuthContext";
import { useChallenges } from "../context/ChallengesContext";
import { useToast } from "../context/ToastContext";
import { useTheme } from "../context/ThemeContext";
import { api } from "../lib/api";

function timeAgo(iso) {
  if (!iso) return "just now";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

const DIFFICULTY_COLOR = {
  Easy: "#22c55e",
  Medium: "#eab308",
  Hard: "#f97316",
  Expert: "#ef4444",
};

const STATUS_LABEL = {
  open: "Open",
  pending: "Pending",
  active: "Active",
  submitted: "Submitted",
  completed: "Completed",
  rejected: "Rejected",
  expired: "Expired",
};

/* ---------- Comment ---------- */

function Comment({ comment, currentUserId, onLike, onReply, onLikeReply }) {
  const [showReply, setShowReply] = useState(false);
  const [replyText, setReplyText] = useState("");
  const myId = String(currentUserId);
  const liked = comment.likes.includes(myId);

  const submitReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    await onReply(comment.id, replyText.trim());
    setReplyText("");
    setShowReply(false);
  };

  return (
    <div className="ig-comment">
      <Link
        to={`/profile?user=${comment.user.id}`}
        className="ig-comment-avatar"
      >
        <Avatar
          src={comment.user.avatar}
          initials={comment.user.initials}
          alt={comment.user.name}
          size="xs"
          shape="round"
        />
      </Link>

      <div className="ig-comment-body">
        <p className="ig-comment-text">
          <Link
            to={`/profile?user=${comment.user.id}`}
            className="ig-comment-user"
          >
            {comment.user.username || comment.user.name}
          </Link>{" "}
          <span>{comment.text}</span>
        </p>

        <div className="ig-comment-meta">
          <span>{timeAgo(comment.createdAt)}</span>
          {comment.likes.length > 0 && (
            <span className="ig-comment-likes">
              {comment.likes.length} like
              {comment.likes.length === 1 ? "" : "s"}
            </span>
          )}
          <button
            type="button"
            className="ig-comment-reply-btn"
            onClick={() => setShowReply((v) => !v)}
          >
            Reply
          </button>
        </div>

        {comment.replies.length > 0 && (
          <div className="ig-replies">
            {comment.replies.map((r) => {
              const rLiked = r.likes.includes(myId);
              return (
                <div key={r.id} className="ig-reply">
                  <Link
                    to={`/profile?user=${r.user.id}`}
                    className="ig-comment-avatar"
                  >
                    <Avatar
                      src={r.user.avatar}
                      initials={r.user.initials}
                      alt={r.user.name}
                      size="xs"
                      shape="round"
                    />
                  </Link>
                  <div className="ig-comment-body">
                    <p className="ig-comment-text">
                      <Link
                        to={`/profile?user=${r.user.id}`}
                        className="ig-comment-user"
                      >
                        {r.user.username || r.user.name}
                      </Link>{" "}
                      <span>{r.text}</span>
                    </p>
                    <div className="ig-comment-meta">
                      <span>{timeAgo(r.createdAt)}</span>
                      <button
                        type="button"
                        className={`ig-comment-like-btn ${
                          rLiked ? "liked" : ""
                        }`}
                        onClick={() => onLikeReply(comment.id, r.id)}
                      >
                        {rLiked ? "♥" : "♡"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {showReply && (
          <form className="ig-reply-form" onSubmit={submitReply}>
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Reply to ${comment.user.username || "user"}…`}
              maxLength={500}
              autoFocus
            />
            <button
              type="submit"
              className="ig-reply-submit"
              disabled={!replyText.trim()}
            >
              Post
            </button>
          </form>
        )}
      </div>

      <button
        type="button"
        className={`ig-comment-like ${liked ? "liked" : ""}`}
        onClick={() => onLike(comment.id)}
        aria-label={liked ? "Unlike" : "Like"}
      >
        {liked ? "♥" : "♡"}
      </button>
    </div>
  );
}

/* ---------- Main ---------- */

function ChallengeDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { theme, toggleTheme } = useTheme();
  const { currentUser } = useAuth();

  const {
    challenges,
    updateStatus,
    makeChallengePublic,
    submitSolution,
    reviewSubmission,
    commentOnChallenge,
    likeComment,
    replyComment,
    likeReply,
    removeChallenge,
    toggleLike,
    hasLiked,
  } = useChallenges();

  const [challenge, setChallenge] = useState(null);
  const [loading, setLoading] = useState(true);
  const [solutionText, setSolutionText] = useState("");
  const [solutionLink, setSolutionLink] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [reviewState, setReviewState] = useState({});
  const [reviewingId, setReviewingId] = useState(null);
  const [showSolutions, setShowSolutions] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    api
      .get(`/api/challenges/${id}`)
      .then(({ challenge }) => mounted && setChallenge(challenge))
      .catch(() => mounted && setChallenge(null))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [id]);

  const live =
    challenges.find((c) => String(c._id) === String(id)) || challenge;

  const creator = live?.creator || {};
  const target = live?.target;
  const isOwner = String(creator.id) === String(currentUser?.id);
  const isTarget = target && String(target.id) === String(currentUser?.id);
  const mySubmission = useMemo(
    () =>
      (live?.submissions || []).find(
        (s) => String(s.user?.id) === String(currentUser?.id),
      ),
    [live, currentUser],
  );
  const completed = live?.status === "completed";
  const liked = live ? hasLiked(live) : false;
  const canSubmit =
    live &&
    !isOwner &&
    !completed &&
    live.status !== "rejected" &&
    live.status !== "pending";

  /* ---------- Menu actions ---------- */
  const handleCopyLink = () => {
    const url = `${window.location.origin}/challenge/${id}`;
    navigator.clipboard?.writeText(url);
    toast.success("Link copied!");
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/challenge/${id}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: live.title, url });
      } catch {}
    } else {
      navigator.clipboard?.writeText(url);
      toast.success("Link copied!");
    }
  };

  const handleReport = () => toast.info("Reported. Our team will review.");
  const handleSave = () => toast.success("Saved to your collection.");

  const handleDelete = async () => {
    try {
      await removeChallenge(id);
      toast.info("Deleted.");
      navigate("/profile");
    } catch (err) {
      toast.error(err.message || "Delete failed.");
    }
  };

  /* ---------- Handlers ---------- */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (solutionText.trim().length < 10) {
      toast.error("At least 10 characters.");
      return;
    }
    setSubmitting(true);
    try {
      await submitSolution(id, {
        text: solutionText.trim(),
        link: solutionLink.trim(),
      });
      toast.success("Submitted!");
      setSolutionText("");
      setSolutionLink("");
    } catch (err) {
      toast.error(err.message || "Failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      await commentOnChallenge(id, commentText.trim());
      setCommentText("");
    } catch (err) {
      toast.error(err.message || "Failed");
    }
  };

  const handleReview = async (submissionId, verdict) => {
    const st = reviewState[submissionId] || {};
    setReviewingId(submissionId);
    try {
      await reviewSubmission(id, {
        submissionId,
        verdict,
        feedback: st.feedback || "",
      });
      toast.success(
        verdict === "accepted" ? "Accepted!" : `Marked ${verdict}`,
      );
    } catch (err) {
      toast.error(err.message || "Failed");
    } finally {
      setReviewingId(null);
    }
  };

  if (loading) {
    return (
      <div className="ig-post-page">
        <div className="ig-post-loading">Loading…</div>
      </div>
    );
  }

  if (!live) {
    return (
      <div className="ig-post-page">
        <header className="ig-post-topbar">
          <button
            type="button"
            className="ig-topbar-btn"
            onClick={() => navigate(-1)}
            aria-label="Back"
          >
            ←
          </button>
          <span className="ig-topbar-title">Post</span>
          <span className="ig-topbar-spacer" />
        </header>
        <div className="ig-post-empty">
          <h3>Post not found</h3>
          <Button variant="primary" onClick={() => navigate("/explore")}>
            Explore
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="ig-post-page">
      <header className="ig-post-topbar">
        <button
          type="button"
          className="ig-topbar-btn"
          onClick={() => navigate(-1)}
          aria-label="Back"
        >
          ←
        </button>

        <span className="ig-topbar-title">Post</span>

        <div className="ig-topbar-right">
          <button
            type="button"
            className="ig-topbar-btn"
            onClick={toggleTheme}
            aria-label="Theme"
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
        </div>
      </header>

      <div className="ig-post-wrap">
        <article className="ig-post-card">
          <header className="ig-post-head">
            <Link
              to={`/profile?user=${creator.id}`}
              className="ig-post-author"
            >
              <div className="ig-avatar-ring">
                <Avatar
                  src={creator.avatar}
                  initials={creator.initials}
                  alt={creator.name}
                  size="sm"
                  shape="round"
                />
              </div>
              <div className="ig-post-author-info">
                <strong>{creator.username || creator.name || "user"}</strong>
                <span>
                  {live.skill} · {timeAgo(live.createdAt)}
                </span>
              </div>
            </Link>

            <div className="ig-post-head-right">
              <span className={`ig-post-status status-${live.status}`}>
                {STATUS_LABEL[live.status] || live.status}
              </span>
              <PostMenu
                isOwner={isOwner}
                onDelete={handleDelete}
                onCopyLink={handleCopyLink}
                onShare={handleShare}
                onReport={handleReport}
                onSave={handleSave}
              />
            </div>
          </header>

          <div className="ig-post-media">
            <div className="ig-media-inner">
              <div className="ig-media-tags">
                <span className="ig-media-skill">{live.skill}</span>
                <span
                  className="ig-media-difficulty"
                  style={{ color: DIFFICULTY_COLOR[live.difficulty] }}
                >
                  {live.difficulty}
                </span>
                {live.isPublic && (
                  <span className="ig-media-public">🌐 Public</span>
                )}
              </div>

              <h1 className="ig-media-title">{live.title}</h1>
              <p className="ig-media-desc">{live.description}</p>

              {target && (
                <div className="ig-media-target">
                  <span>Direct to</span>
                  <Avatar
                    src={target.avatar}
                    initials={target.initials}
                    alt={target.name}
                    size="xs"
                    shape="round"
                  />
                  <Link to={`/profile?user=${target.id}`}>
                    <strong>{target.username || target.name}</strong>
                  </Link>
                </div>
              )}

              {(live.tags || []).length > 0 && (
                <div className="ig-media-tags-row">
                  {live.tags.map((t) => (
                    <span key={t} className="ig-media-hash">
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="ig-post-actions">
            <button
              type="button"
              className={`ig-action-btn ${liked ? "liked" : ""}`}
              onClick={() => toggleLike(id)}
              aria-label={liked ? "Unlike" : "Like"}
            >
              <svg viewBox="0 0 24 24" width="24" height="24">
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
              onClick={() =>
                document.getElementById("ig-comment-input")?.focus()
              }
              aria-label="Comment"
            >
              <svg
                viewBox="0 0 24 24"
                width="24"
                height="24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <button
              type="button"
              className="ig-action-btn"
              onClick={handleShare}
              aria-label="Share"
            >
              <svg
                viewBox="0 0 24 24"
                width="24"
                height="24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <div className="ig-post-actions-right" />
          </div>

          <div className="ig-post-body">
            <p className="ig-likes-count">
              {live.likeCount || 0} like
              {(live.likeCount || 0) === 1 ? "" : "s"}
            </p>

            <p className="ig-caption">
              <Link
                to={`/profile?user=${creator.id}`}
                className="ig-caption-user"
              >
                {creator.username || creator.name}
              </Link>{" "}
              <span className="ig-caption-text">{live.title}</span>
            </p>

            <div className="ig-details-meta">
              <span>⚡ +{live.xp} XP</span>
              <span>⏱ {live.timeLimit}</span>
              <span>📝 {(live.submissions || []).length} submissions</span>
            </div>

            {(live.comments || []).length > 0 && (
              <div className="ig-comments-preview">
                {(live.comments || []).slice(0, 3).map((c) => (
                  <p key={c.id} className="ig-comment-text">
                    <Link
                      to={`/profile?user=${c.user.id}`}
                      className="ig-comment-user"
                    >
                      {c.user.username || c.user.name}
                    </Link>{" "}
                    <span>{c.text}</span>
                  </p>
                ))}
              </div>
            )}

            <span className="ig-post-time">{timeAgo(live.createdAt)}</span>
          </div>

          <form className="ig-add-comment" onSubmit={handleComment}>
            <Avatar
              src={currentUser?.avatar}
              initials={currentUser?.initials}
              alt={currentUser?.name}
              size="xs"
              shape="round"
            />
            <input
              id="ig-comment-input"
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Add a comment…"
              maxLength={800}
            />
            <button
              type="submit"
              className="ig-comment-post"
              disabled={!commentText.trim()}
            >
              Post
            </button>
          </form>
        </article>

        {(live.comments || []).length > 0 && (
          <section className="ig-post-comments-full">
            <h3 className="ig-post-comments-title">
              Comments ({(live.comments || []).length})
            </h3>
            {live.comments.map((c) => (
              <Comment
                key={c.id}
                comment={c}
                currentUserId={currentUser?.id}
                onLike={(cid) => likeComment(id, cid)}
                onReply={(cid, text) => replyComment(id, cid, text)}
                onLikeReply={(cid, rid) => likeReply(id, cid, rid)}
              />
            ))}
          </section>
        )}

        {canSubmit && (
          <section className="ig-post-section">
            <h3 className="ig-post-section-title">Submit solution</h3>

            {mySubmission && mySubmission.status !== "pending" && (
              <div
                className={`ig-submission-banner status-${mySubmission.status}`}
              >
                <strong>
                  {mySubmission.status === "accepted"
                    ? "✓ Accepted"
                    : mySubmission.status === "rejected"
                    ? "× Rejected"
                    : mySubmission.status === "invalid"
                    ? "⚠ Invalid"
                    : "× Wrong"}
                </strong>
                {mySubmission.feedback && <p>{mySubmission.feedback}</p>}
              </div>
            )}

            <form onSubmit={handleSubmit} className="ig-submit-form">
              <textarea
                rows={4}
                value={solutionText}
                onChange={(e) => setSolutionText(e.target.value)}
                placeholder="Paste code / explain approach…"
                maxLength={5000}
              />
              <input
                type="url"
                value={solutionLink}
                onChange={(e) => setSolutionLink(e.target.value)}
                placeholder="Link (optional)"
              />
              <button
                type="submit"
                className="ig-btn-primary"
                disabled={submitting}
              >
                {submitting ? "Submitting…" : "Submit"}
              </button>
            </form>
          </section>
        )}

        {isOwner && (live.submissions || []).length > 0 && (
          <section className="ig-post-section">
            <button
              type="button"
              className="ig-solutions-toggle"
              onClick={() => setShowSolutions((v) => !v)}
            >
              <h3 className="ig-post-section-title">
                {(live.submissions || []).length} submission
                {(live.submissions || []).length === 1 ? "" : "s"}
              </h3>
              <span>{showSolutions ? "▲" : "▼"}</span>
            </button>

            {showSolutions && (
              <div className="ig-submissions-list">
                {live.submissions.map((s) => {
                  const solver = s.user || {};
                  const st = reviewState[s.id] || {};
                  return (
                    <div
                      key={s.id}
                      className={`ig-submission status-${s.status}`}
                    >
                      <div className="ig-submission-head">
                        <Link
                          to={`/profile?user=${solver.id}`}
                          className="ig-submission-user"
                        >
                          <Avatar
                            src={solver.avatar}
                            initials={solver.initials}
                            alt={solver.name}
                            size="xs"
                            shape="round"
                          />
                          <strong>{solver.username || solver.name}</strong>
                        </Link>
                        <span
                          className={`ig-submission-badge status-${s.status}`}
                        >
                          {s.status}
                        </span>
                      </div>

                      <pre className="ig-submission-text">{s.text}</pre>
                      {s.link && (
                        <a
                          href={s.link}
                          target="_blank"
                          rel="noreferrer"
                          className="ig-submission-link"
                        >
                          🔗 Link
                        </a>
                      )}

                      {s.status === "pending" ? (
                        <>
                          <input
                            type="text"
                            className="ig-review-feedback"
                            placeholder="Feedback (optional)"
                            value={st.feedback || ""}
                            onChange={(e) =>
                              setReviewState((prev) => ({
                                ...prev,
                                [s.id]: {
                                  ...prev[s.id],
                                  feedback: e.target.value,
                                },
                              }))
                            }
                          />
                          <div className="ig-review-btns">
                            <button
                              type="button"
                              className="ig-review-btn accept"
                              onClick={() => handleReview(s.id, "accepted")}
                              disabled={reviewingId === s.id}
                            >
                              ✓ Accept
                            </button>
                            <button
                              type="button"
                              className="ig-review-btn wrong"
                              onClick={() => handleReview(s.id, "wrong")}
                              disabled={reviewingId === s.id}
                            >
                              Wrong
                            </button>
                            <button
                              type="button"
                              className="ig-review-btn invalid"
                              onClick={() => handleReview(s.id, "invalid")}
                              disabled={reviewingId === s.id}
                            >
                              Invalid
                            </button>
                          </div>
                        </>
                      ) : (
                        s.feedback && (
                          <p className="ig-submission-feedback">
                            💬 {s.feedback}
                          </p>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {isTarget && live.status === "pending" && (
          <section className="ig-post-section">
            <div className="ig-target-controls">
              <button
                type="button"
                className="ig-btn-primary"
                onClick={async () => {
                  await updateStatus(id, "active");
                  toast.success("Accepted");
                }}
              >
                Accept
              </button>
              <button
                type="button"
                className="ig-btn-outline"
                onClick={async () => {
                  await updateStatus(id, "rejected");
                  toast.info("Declined");
                }}
              >
                Decline
              </button>
            </div>
          </section>
        )}

        {isTarget &&
          live.status !== "pending" &&
          live.status !== "rejected" && (
            <section className="ig-post-section">
              <div className="ig-target-controls">
                <button
                  type="button"
                  className="ig-btn-outline"
                  onClick={async () => {
                    const next = !live.madePublicByTarget;
                    await makeChallengePublic(id, next);
                    toast.success(next ? "Public now" : "Private now");
                  }}
                >
                  {live.madePublicByTarget
                    ? "🔒 Make private"
                    : "🌐 Make public"}
                </button>
              </div>
            </section>
          )}
      </div>
    </div>
  );
}

export default ChallengeDetails;