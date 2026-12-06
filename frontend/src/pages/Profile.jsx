import { useTheme } from "../context/ThemeContext";
import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import Avatar from "../components/Avatar";
import Button from "../components/Button";
import OnlineBadge from "../components/OnlineBadge";
import { useAuth } from "../context/AuthContext";
import { useSocial } from "../context/SocialContext";
import { useChat } from "../context/ChatContext";
import { useChallenges } from "../context/ChallengesContext";
import { useToast } from "../context/ToastContext";

const DIFFICULTY_COLOR = {
  Easy: "#22c55e",
  Medium: "#eab308",
  Hard: "#f97316",
  Expert: "#ef4444",
};

/* ---------- Grid item ---------- */

function GridItem({ challenge, onClick }) {
  return (
    <button
      type="button"
      className="ig-grid-item"
      onClick={onClick}
      aria-label={challenge.title}
    >
      <div className="ig-grid-item-content">
        <span className="ig-grid-skill">{challenge.skill}</span>
        <strong className="ig-grid-title">{challenge.title}</strong>
        <div className="ig-grid-bottom">
          <span
            className="ig-grid-diff"
            style={{ color: DIFFICULTY_COLOR[challenge.difficulty] }}
          >
            {challenge.difficulty}
          </span>
          <span className="ig-grid-xp">⚡ {challenge.xp}</span>
        </div>
      </div>

      <div className="ig-grid-overlay">
        <span>❤️ {challenge.likeCount || 0}</span>
        <span>💬 {(challenge.comments || []).length}</span>
      </div>
    </button>
  );
}

/* ---------- User row (Follow list) ---------- */

function UserRow({ person, currentUser, isFollowing, toggleFollow }) {
  const me = currentUser?.id;
  const iFollow = isFollowing(person.id);
  const isMe = person.id === me;

  return (
    <div className="ig-user-row">
      <Link to={`/profile?user=${person.id}`} className="ig-user-row-link">
        <Avatar
          src={person.avatar}
          initials={person.initials}
          alt={person.name}
          size="sm"
          shape="round"
        />
        <div className="ig-user-row-info">
          <strong>{person.username || person.name}</strong>
          <span>{person.name}</span>
        </div>
      </Link>

      {!isMe && (
        <button
          type="button"
          className={`ig-btn-follow small ${iFollow ? "following" : ""}`}
          onClick={() => toggleFollow(person.id)}
        >
          {iFollow ? "Following" : "Follow"}
        </button>
      )}
    </div>
  );
}

/* ---------- Profile ---------- */

function Profile() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { currentUser } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const {
    userById,
    isFollowing,
    isFollowedBy,
    toggleFollow,
    getFollowers,
    getFollowing,
    followerCount,
    followingCount,
    canDM,
  } = useSocial();

  const { ensureConversation, hasConversationWith } = useChat();

  const {
    getByCreator,
    getReceivedBy,
    acceptChallenge,
    rejectChallenge,
    makeChallengePublic,
  } = useChallenges();

  const userId = params.get("user");
  const isSelf = !userId || userId === currentUser?.id;
  const targetUser = isSelf ? currentUser : userById(userId);

  const [tab, setTab] = useState("posts");

  const userChallenges = useMemo(
    () => (targetUser ? getByCreator(targetUser.id) : []),
    [getByCreator, targetUser],
  );
  const receivedChallenges = useMemo(
    () => (isSelf && currentUser ? getReceivedBy(currentUser.id) : []),
    [getReceivedBy, isSelf, currentUser],
  );
  const pendingReceived = useMemo(
    () => receivedChallenges.filter((c) => c.status === "pending"),
    [receivedChallenges],
  );

  /* Followers + following lists */
  const followersList = useMemo(
    () => (targetUser ? getFollowers(targetUser.id) : []),
    [getFollowers, targetUser],
  );
  const followingList = useMemo(
    () => (targetUser ? getFollowing(targetUser.id) : []),
    [getFollowing, targetUser],
  );

  /* Can see follows? */
  const canSeeFollows =
    isSelf || !targetUser?.isPrivate || isFollowedBy(targetUser?.id);

  if (!targetUser) {
    return (
      <div className="page">
        <section className="section">
          <div className="empty-state empty-state-lg">
            <h3>User not found</h3>
            <div className="empty-actions">
              <Button to="/leaderboard" variant="primary">
                Back to Leaderboard
              </Button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const profile = targetUser;
  const iFollowThem = isFollowing(profile.id);
  const isFollowedByThem = isFollowedBy(profile.id);

  const handleFollowToggle = () => {
    toggleFollow(profile.id);
    toast.success(
      iFollowThem ? `Unfollowed ${profile.name}` : `Following ${profile.name}`,
    );
  };

  const handleDM = async () => {
    if (!canDM(profile.id)) {
      toast.error("This user only allows DMs from followers.");
      return;
    }
    try {
      if (!hasConversationWith(profile.id)) {
        await ensureConversation({
          id: profile.id,
          name: profile.name,
          initials: profile.initials,
          avatar: profile.avatar,
          username: profile.username,
        });
      }
      navigate(`/messages?with=${profile.id}`);
    } catch (err) {
      toast.error(err.message || "Could not open chat.");
    }
  };

  const handleAccept = async (c) => {
    try {
      await acceptChallenge(c.id);
      toast.success("Challenge accepted");
    } catch {
      toast.error("Failed");
    }
  };

  const handleDecline = async (c) => {
    try {
      await rejectChallenge(c.id);
      toast.info("Declined");
    } catch {
      toast.error("Failed");
    }
  };

  const handleMakePublic = async (c) => {
    try {
      const next = !c.madePublicByTarget;
      await makeChallengePublic(c.id, next);
      toast.success(next ? "Public now" : "Private now");
    } catch {
      toast.error("Failed");
    }
  };

  const handleFollowRowToggle = (personId) => {
    toggleFollow(personId);
  };

  return (
    <div className="page ig-profile-page">
      <header className="ig-simple-topbar">
  <button
    type="button"
    className="ig-topbar-btn"
    onClick={() => navigate(-1)}
    aria-label="Back"
    title="Back"
  >
    ←
  </button>

  <span className="ig-simple-topbar-title">
    {profile.username}
  </span>

  <div className="ig-simple-topbar-right">
    <button
      type="button"
      className="ig-topbar-btn"
      onClick={toggleTheme}
      aria-label="Toggle theme"
      title="Toggle theme"
    >
      {theme === "dark" ? "☀️" : "🌙"}
    </button>

    {isSelf && (
      <Link
        to="/settings"
        className="ig-topbar-btn"
        aria-label="Settings"
        title="Settings"
      >
        ⚙️
      </Link>
    )}
  </div>
</header>
      <section className="ig-profile-section">
        
        {/* ---------- Header ---------- */}
        <header className="ig-profile-header">
          <div className="ig-profile-avatar-col">
            <div className="ig-profile-avatar-ring">
              <Avatar
                src={profile.avatar}
                initials={profile.initials}
                alt={profile.name}
                size="xxl"
                shape="round"
              />
            </div>
          </div>

          <div className="ig-profile-info-col">
            <div className="ig-profile-title-row">
              <h1 className="ig-profile-username">{profile.username}</h1>

              <div className="ig-profile-actions">
  {isSelf ? (
    <Link
      to="/settings?section=profile"
      className="ig-btn-outline"
    >
      Edit profile
    </Link>
  ) : (
                  <>
                    <button
                      type="button"
                      className={`ig-btn-follow ${
                        iFollowThem ? "following" : ""
                      }`}
                      onClick={handleFollowToggle}
                    >
                      {iFollowThem ? "Following" : "Follow"}
                    </button>
                    <button
                      type="button"
                      className={`ig-btn-outline ${
                        !canDM(profile.id) ? "disabled" : ""
                      }`}
                      onClick={handleDM}
                    >
                      Message
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Stats — clickable */}
            <ul className="ig-profile-stats">
              <li onClick={() => setTab("posts")}>
                <strong>{userChallenges.length}</strong>
                <span>posts</span>
              </li>
              <li onClick={() => setTab("followers")}>
                <strong>{followerCount(profile.id).toLocaleString()}</strong>
                <span>followers</span>
              </li>
              <li onClick={() => setTab("following")}>
                <strong>{followingCount(profile.id).toLocaleString()}</strong>
                <span>following</span>
              </li>
            </ul>

            {/* Bio */}
            <div className="ig-profile-bio">
              <div className="ig-bio-name">
                {profile.name}
                {profile.title && profile.title !== "New Challenger" && (
                  <span className="ig-bio-title"> · {profile.title}</span>
                )}
              </div>

              {profile.bio && <p className="ig-bio-text">{profile.bio}</p>}

              <div className="ig-bio-meta">
                {profile.qualification && (
                  <span className="ig-bio-chip">{profile.qualification}</span>
                )}
                {profile.field && (
                  <span className="ig-bio-chip">{profile.field}</span>
                )}
                {profile.location && (
                  <span className="ig-bio-chip">📍 {profile.location}</span>
                )}
              </div>

              <div className="ig-bio-presence">
                <OnlineBadge user={profile} size="inline" />
                {isFollowedByThem && !isSelf && (
                  <span className="ig-follows-you">Follows you</span>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* ---------- Tabs ---------- */}
        <nav className="ig-profile-tabs">
          <button
            type="button"
            className={`ig-tab ${tab === "posts" ? "active" : ""}`}
            onClick={() => setTab("posts")}
          >
            <span className="ig-tab-icon">▦</span>
            <span className="ig-tab-label">Posts</span>
          </button>

          <button
            type="button"
            className={`ig-tab ${tab === "followers" ? "active" : ""}`}
            onClick={() => setTab("followers")}
          >
            <span className="ig-tab-icon">👥</span>
            <span className="ig-tab-label">Followers</span>
          </button>

          <button
            type="button"
            className={`ig-tab ${tab === "following" ? "active" : ""}`}
            onClick={() => setTab("following")}
          >
            <span className="ig-tab-icon">👤</span>
            <span className="ig-tab-label">Following</span>
          </button>

          {isSelf && (
            <button
              type="button"
              className={`ig-tab ${tab === "received" ? "active" : ""}`}
              onClick={() => setTab("received")}
            >
              <span className="ig-tab-icon">📥</span>
              <span className="ig-tab-label">
                Received
                {pendingReceived.length > 0 && (
                  <span className="ig-tab-badge">
                    {pendingReceived.length}
                  </span>
                )}
              </span>
            </button>
          )}

          <button
            type="button"
            className={`ig-tab ${tab === "about" ? "active" : ""}`}
            onClick={() => setTab("about")}
          >
            <span className="ig-tab-icon">ⓘ</span>
            <span className="ig-tab-label">About</span>
          </button>
        </nav>

        {/* ---------- Tab: Posts ---------- */}
        {tab === "posts" && (
          <div className="ig-profile-content">
            {userChallenges.length === 0 ? (
              <div className="ig-empty">
                <div className="ig-empty-icon">📷</div>
                <h3>No Posts Yet</h3>
                <p>
                  {isSelf
                    ? "Create your first challenge to see it here."
                    : "This user hasn't posted anything yet."}
                </p>
                {isSelf && (
                  <Link to="/create" className="ig-btn-primary">
                    Create Challenge
                  </Link>
                )}
              </div>
            ) : (
              <div className="ig-grid">
                {userChallenges.map((c) => (
                  <GridItem
                    key={c.id}
                    challenge={c}
                    onClick={() => navigate(`/challenge/${c.id}`)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ---------- Tab: Followers ---------- */}
        {tab === "followers" && (
          <div className="ig-profile-content">
            {!canSeeFollows ? (
              <div className="ig-empty">
                <div className="ig-empty-icon">🔒</div>
                <h3>This Account is Private</h3>
                <p>Follow to see their followers.</p>
              </div>
            ) : followersList.length === 0 ? (
              <div className="ig-empty">
                <div className="ig-empty-icon">👥</div>
                <h3>No Followers Yet</h3>
                <p>
                  {isSelf
                    ? "Share your profile to get discovered."
                    : "Be the first to follow them."}
                </p>
              </div>
            ) : (
              <div className="ig-user-list">
                {followersList.map((p) => (
                  <UserRow
                    key={p.id}
                    person={p}
                    currentUser={currentUser}
                    isFollowing={isFollowing}
                    toggleFollow={handleFollowRowToggle}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ---------- Tab: Following ---------- */}
        {tab === "following" && (
          <div className="ig-profile-content">
            {!canSeeFollows ? (
              <div className="ig-empty">
                <div className="ig-empty-icon">🔒</div>
                <h3>This Account is Private</h3>
                <p>Follow to see who they follow.</p>
              </div>
            ) : followingList.length === 0 ? (
              <div className="ig-empty">
                <div className="ig-empty-icon">👤</div>
                <h3>Not Following Anyone</h3>
                <p>Find players in the arena.</p>
              </div>
            ) : (
              <div className="ig-user-list">
                {followingList.map((p) => (
                  <UserRow
                    key={p.id}
                    person={p}
                    currentUser={currentUser}
                    isFollowing={isFollowing}
                    toggleFollow={handleFollowRowToggle}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ---------- Tab: Received ---------- */}
        {isSelf && tab === "received" && (
          <div className="ig-profile-content">
            {receivedChallenges.length === 0 ? (
              <div className="ig-empty">
                <div className="ig-empty-icon">📥</div>
                <h3>No Challenges Received</h3>
                <p>Direct challenges will appear here.</p>
              </div>
            ) : (
              <div className="ig-received-list">
                {receivedChallenges.map((c) => (
                  <div key={c.id} className="ig-received-item">
                    <Link
                      to={`/profile?user=${c.creatorId}`}
                      className="ig-received-author"
                    >
                      <Avatar
                        src={c.creatorAvatar}
                        initials={c.creatorInitials}
                        alt={c.creatorName}
                        size="sm"
                        shape="round"
                      />
                      <div>
                        <strong>
                          {c.creatorUsername || c.creatorName}
                        </strong>
                        <span>sent you a challenge</span>
                      </div>
                    </Link>

                    <div className="ig-received-body">
                      <h3>{c.title}</h3>
                      <p>{c.description}</p>
                      <div className="ig-received-tags">
                        <span>{c.skill}</span>
                        <span
                          style={{ color: DIFFICULTY_COLOR[c.difficulty] }}
                        >
                          {c.difficulty}
                        </span>
                        <span>⚡ {c.xp} XP</span>
                      </div>
                    </div>

                    <div className="ig-received-actions">
                      <button
                        type="button"
                        className="ig-btn-primary"
                        onClick={() => navigate(`/challenge/${c.id}`)}
                      >
                        Open
                      </button>

                      {c.status === "pending" && (
                        <>
                          <button
                            type="button"
                            className="ig-btn-outline"
                            onClick={() => handleAccept(c)}
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            className="ig-btn-ghost"
                            onClick={() => handleDecline(c)}
                          >
                            Decline
                          </button>
                        </>
                      )}

                      {(c.status === "active" || c.status === "submitted") && (
                        <button
                          type="button"
                          className="ig-btn-ghost"
                          onClick={() => handleMakePublic(c)}
                        >
                          {c.madePublicByTarget
                            ? "Make private"
                            : "Make public"}
                        </button>
                      )}

                      {c.status === "completed" && (
                        <span className="ig-received-done">✓ Completed</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ---------- Tab: About ---------- */}
        {tab === "about" && (
          <div className="ig-profile-content">
            <div className="ig-about">
              <div className="ig-about-row">
                <span>Level</span>
                <strong>{profile.level ?? 1}</strong>
              </div>
              <div className="ig-about-row">
                <span>XP</span>
                <strong>{(profile.xp ?? 0).toLocaleString()}</strong>
              </div>
              <div className="ig-about-row">
                <span>Reputation</span>
                <strong>{profile.reputation ?? 0}</strong>
              </div>
              <div className="ig-about-row">
                <span>Streak</span>
                <strong>{profile.streak ?? 0}d</strong>
              </div>
              <div className="ig-about-row">
                <span>Challenges solved</span>
                <strong>{profile.stats?.solved ?? 0}</strong>
              </div>
              <div className="ig-about-row">
                <span>Challenges created</span>
                <strong>{profile.stats?.created ?? 0}</strong>
              </div>
            </div>

            {(profile.skills || []).length > 0 && (
              <div className="ig-about-skills">
                <h3>Skills</h3>
                {(profile.skills || []).map((s) => (
                  <div key={s.name} className="ig-about-skill">
                    <span>{s.name}</span>
                    <div className="ig-about-skill-bar">
                      <div style={{ width: `${s.level}%` }} />
                    </div>
                    <strong>{s.level}%</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default Profile;