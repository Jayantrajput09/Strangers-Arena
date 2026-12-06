const Challenge = require("../models/Challenge");
const ChallengeLike = require("../models/ChallengeLike");
const User = require("../models/User");

/* =========================================================
   Helpers
========================================================= */

async function populateChallenge(id) {
  return Challenge.findById(id)
    .populate("creator", "-passwordHash")
    .populate("targetUser", "-passwordHash")
    .populate("submissions.user", "-passwordHash")
    .populate("comments.user", "-passwordHash")
    .populate("comments.replies.user", "-passwordHash");
}

/* =========================================================
   CREATE
========================================================= */
async function create(req, res) {
  try {
    const {
      title,
      description,
      skill,
      difficulty,
      xp,
      timeLimit,
      isPublic,
      targetUserId,
      tags,
    } = req.body || {};

    if (!title || title.trim().length < 6)
      return res
        .status(400)
        .json({ error: "Title must be at least 6 characters." });
    if (!description || description.trim().length < 20)
      return res
        .status(400)
        .json({ error: "Description must be at least 20 characters." });
    if (!skill) return res.status(400).json({ error: "Skill is required." });

    if (targetUserId) {
      const exists = await User.exists({ _id: targetUserId });
      if (!exists)
        return res.status(404).json({ error: "Target user not found." });
    }

    const challenge = await Challenge.create({
      creator: req.user._id,
      targetUser: targetUserId || null,
      title: title.trim(),
      description: description.trim(),
      skill,
      difficulty: difficulty || "Medium",
      xp: Number(xp) || 100,
      timeLimit: timeLimit || "24 hours",
      isPublic: targetUserId ? isPublic === true : isPublic !== false,
      status: targetUserId ? "pending" : "open",
      tags: Array.isArray(tags) ? tags.slice(0, 10) : [],
    });

    req.user.stats.created = (req.user.stats.created || 0) + 1;
    req.user.challengesCreated = (req.user.challengesCreated || 0) + 1;
    req.user.markModified("stats");
    await req.user.save();

    const populated = await populateChallenge(challenge._id);

    const io = req.app.get("io");
    if (io) {
      io.emit("challenge:new", { challenge: populated });
      if (targetUserId)
        io.to(`user:${targetUserId}`).emit("challenge:direct", {
          challenge: populated,
        });
    }

    return res.json({ challenge: populated });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Create failed." });
  }
}

/* =========================================================
   LIST / GET
========================================================= */
async function list(req, res) {
  try {
    const myId = req.user._id;
    const challenges = await Challenge.find({
      $or: [
        { isPublic: true },
        { madePublicByTarget: true },
        { creator: myId },
        { targetUser: myId },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(200)
      .populate("creator", "-passwordHash")
      .populate("targetUser", "-passwordHash")
      .populate("submissions.user", "-passwordHash")
      .populate("comments.user", "-passwordHash")
      .populate("comments.replies.user", "-passwordHash");

    const ids = challenges.map((c) => c._id);
    const myLikes = await ChallengeLike.find({
      user: myId,
      challenge: { $in: ids },
    }).select("challenge");
    const myLikeSet = new Set(myLikes.map((l) => String(l.challenge)));

    return res.json({
      challenges: challenges.map((c) => ({
        ...c.toObject(),
        liked: myLikeSet.has(String(c._id)),
      })),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed." });
  }
}

async function getOne(req, res) {
  try {
    const challenge = await populateChallenge(req.params.id);
    if (!challenge) return res.status(404).json({ error: "Not found." });

    const liked = await ChallengeLike.exists({
      user: req.user._id,
      challenge: challenge._id,
    });

    return res.json({
      challenge: { ...challenge.toObject(), liked: Boolean(liked) },
    });
  } catch {
    return res.status(500).json({ error: "Failed." });
  }
}

async function byUser(req, res) {
  try {
    const challenges = await Challenge.find({ creator: req.params.userId })
      .sort({ createdAt: -1 })
      .populate("creator", "-passwordHash")
      .populate("targetUser", "-passwordHash");

    const myLikes = await ChallengeLike.find({
      user: req.user._id,
      challenge: { $in: challenges.map((c) => c._id) },
    }).select("challenge");
    const likeSet = new Set(myLikes.map((l) => String(l.challenge)));

    return res.json({
      challenges: challenges.map((c) => ({
        ...c.toObject(),
        liked: likeSet.has(String(c._id)),
      })),
    });
  } catch {
    return res.status(500).json({ error: "Failed." });
  }
}

async function received(req, res) {
  try {
    const challenges = await Challenge.find({ targetUser: req.user._id })
      .sort({ createdAt: -1 })
      .populate("creator", "-passwordHash")
      .populate("targetUser", "-passwordHash");
    return res.json({ challenges });
  } catch {
    return res.status(500).json({ error: "Failed." });
  }
}

/* =========================================================
   UPDATE / DELETE
========================================================= */
async function updateStatus(req, res) {
  try {
    const { status } = req.body || {};
    if (!status) return res.status(400).json({ error: "Status required." });

    const challenge = await Challenge.findById(req.params.id);
    if (!challenge) return res.status(404).json({ error: "Not found." });

    const isOwner = String(challenge.creator) === String(req.user._id);
    const isTarget = String(challenge.targetUser) === String(req.user._id);
    if (!isOwner && !isTarget)
      return res.status(403).json({ error: "Not allowed." });

    challenge.status = status;
    if (status === "active" && !challenge.acceptedAt)
      challenge.acceptedAt = new Date();
    if (status === "completed" && !challenge.completedAt)
      challenge.completedAt = new Date();
    await challenge.save();

    const populated = await populateChallenge(challenge._id);

    const io = req.app.get("io");
    if (io) io.emit("challenge:update", { challenge: populated });

    return res.json({ challenge: populated });
  } catch {
    return res.status(500).json({ error: "Failed." });
  }
}

async function makePublic(req, res) {
  try {
    const { public: makeItPublic } = req.body || {};
    const challenge = await Challenge.findById(req.params.id);
    if (!challenge) return res.status(404).json({ error: "Not found." });

    if (String(challenge.targetUser) !== String(req.user._id))
      return res.status(403).json({ error: "Only target can do this." });

    challenge.madePublicByTarget = Boolean(makeItPublic);
    if (makeItPublic) challenge.isPublic = true;
    await challenge.save();

    const populated = await populateChallenge(challenge._id);

    const io = req.app.get("io");
    if (io) io.emit("challenge:update", { challenge: populated });

    return res.json({ challenge: populated });
  } catch {
    return res.status(500).json({ error: "Failed." });
  }
}

async function remove(req, res) {
  try {
    const challenge = await Challenge.findById(req.params.id);
    if (!challenge) return res.status(404).json({ error: "Not found." });
    if (String(challenge.creator) !== String(req.user._id))
      return res.status(403).json({ error: "Not allowed." });

    await Challenge.deleteOne({ _id: challenge._id });
    await ChallengeLike.deleteMany({ challenge: challenge._id });

    const io = req.app.get("io");
    if (io) io.emit("challenge:delete", { id: challenge._id });

    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Failed." });
  }
}

/* =========================================================
   SUBMIT / REVIEW
========================================================= */
async function submitSolution(req, res) {
  try {
    const { text, link } = req.body || {};
    if (!text || text.trim().length < 10)
      return res
        .status(400)
        .json({ error: "Solution must be at least 10 characters." });

    const challenge = await Challenge.findById(req.params.id);
    if (!challenge) return res.status(404).json({ error: "Not found." });

    if (String(challenge.creator) === String(req.user._id))
      return res.status(400).json({ error: "Cannot submit to your own." });
    if (challenge.status === "completed")
      return res.status(400).json({ error: "Already completed." });

    challenge.submissions = challenge.submissions.filter(
      (s) =>
        !(
          String(s.user) === String(req.user._id) &&
          s.status === "pending"
        ),
    );

    challenge.submissions.push({
      user: req.user._id,
      text: text.trim(),
      link: (link || "").trim(),
      status: "pending",
    });

    challenge.status = "submitted";
    await challenge.save();

    const populated = await populateChallenge(challenge._id);

    const io = req.app.get("io");
    if (io) {
      io.emit("challenge:update", { challenge: populated });
      io.to(`user:${challenge.creator}`).emit("challenge:submission", {
        challenge: populated,
      });
    }

    return res.json({ challenge: populated });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Submit failed." });
  }
}

async function reviewSubmission(req, res) {
  try {
    const { submissionId, verdict, feedback } = req.body || {};
    if (!submissionId || !verdict)
      return res.status(400).json({ error: "submissionId + verdict required." });

    const allowed = ["accepted", "rejected", "invalid", "wrong"];
    if (!allowed.includes(verdict))
      return res.status(400).json({ error: "Invalid verdict." });

    const challenge = await Challenge.findById(req.params.id);
    if (!challenge) return res.status(404).json({ error: "Not found." });
    if (String(challenge.creator) !== String(req.user._id))
      return res.status(403).json({ error: "Only creator can review." });

    const submission = challenge.submissions.id(submissionId);
    if (!submission)
      return res.status(404).json({ error: "Submission not found." });

    submission.status = verdict;
    submission.feedback = (feedback || "").slice(0, 1000);
    submission.reviewedAt = new Date();
    submission.reviewedBy = req.user._id;

    if (verdict === "accepted") {
      challenge.status = "completed";
      challenge.completedAt = new Date();

      const solver = await User.findById(submission.user);
      if (solver) {
        const xpForLevel = (lvl) => 500 + (lvl - 1) * 250;
        let xp = solver.xp + (challenge.xp || 0);
        let level = solver.level;
        while (xp >= xpForLevel(level)) {
          xp -= xpForLevel(level);
          level += 1;
        }
        solver.xp = xp;
        solver.level = level;
        solver.reputation = (solver.reputation || 0) + 1;
        solver.stats.solved = (solver.stats.solved || 0) + 1;
        solver.stats.won = (solver.stats.won || 0) + 1;
        solver.challengesCompleted = (solver.challengesCompleted || 0) + 1;
        solver.markModified("stats");
        await solver.save();

        const io = req.app.get("io");
        if (io)
          io.to(`user:${solver._id}`).emit("challenge:accepted", {
            challengeId: challenge._id,
            xp: challenge.xp,
          });
      }
    }

    const anyPending = challenge.submissions.some((s) => s.status === "pending");
    if (!anyPending && challenge.status === "submitted") {
      challenge.status = challenge.targetUser ? "active" : "open";
    }

    await challenge.save();

    const populated = await populateChallenge(challenge._id);

    const io = req.app.get("io");
    if (io) io.emit("challenge:update", { challenge: populated });

    return res.json({ challenge: populated });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Review failed." });
  }
}

/* =========================================================
   COMMENTS
========================================================= */
async function comment(req, res) {
  try {
    const { text } = req.body || {};
    if (!text || text.trim().length < 1)
      return res.status(400).json({ error: "Comment required." });

    const challenge = await Challenge.findById(req.params.id);
    if (!challenge) return res.status(404).json({ error: "Not found." });

    challenge.comments.push({
      user: req.user._id,
      text: text.trim().slice(0, 800),
      likes: [],
      replies: [],
    });

    await challenge.save();
    const populated = await populateChallenge(challenge._id);

    const io = req.app.get("io");
    if (io) io.emit("challenge:update", { challenge: populated });

    return res.json({ challenge: populated });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed." });
  }
}

async function likeComment(req, res) {
  try {
    const { id, commentId } = req.params;
    const challenge = await Challenge.findById(id);
    if (!challenge) return res.status(404).json({ error: "Not found." });

    const comment = challenge.comments.id(commentId);
    if (!comment) return res.status(404).json({ error: "Comment not found." });

    const myId = String(req.user._id);
    const has = comment.likes.some((u) => String(u) === myId);

    if (has) {
      comment.likes = comment.likes.filter((u) => String(u) !== myId);
    } else {
      comment.likes.push(req.user._id);
    }

    await challenge.save();
    const populated = await populateChallenge(challenge._id);

    const io = req.app.get("io");
    if (io) io.emit("challenge:update", { challenge: populated });

    return res.json({ challenge: populated });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed." });
  }
}

async function replyComment(req, res) {
  try {
    const { id, commentId } = req.params;
    const { text } = req.body || {};
    if (!text || text.trim().length < 1)
      return res.status(400).json({ error: "Reply required." });

    const challenge = await Challenge.findById(id);
    if (!challenge) return res.status(404).json({ error: "Not found." });

    const comment = challenge.comments.id(commentId);
    if (!comment) return res.status(404).json({ error: "Comment not found." });

    comment.replies.push({
      user: req.user._id,
      text: text.trim().slice(0, 500),
      likes: [],
    });

    await challenge.save();
    const populated = await populateChallenge(challenge._id);

    const io = req.app.get("io");
    if (io) io.emit("challenge:update", { challenge: populated });

    return res.json({ challenge: populated });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed." });
  }
}

async function likeReply(req, res) {
  try {
    const { id, commentId, replyId } = req.params;
    const challenge = await Challenge.findById(id);
    if (!challenge) return res.status(404).json({ error: "Not found." });

    const comment = challenge.comments.id(commentId);
    if (!comment) return res.status(404).json({ error: "Comment not found." });

    const reply = comment.replies.id(replyId);
    if (!reply) return res.status(404).json({ error: "Reply not found." });

    const myId = String(req.user._id);
    const has = reply.likes.some((u) => String(u) === myId);

    if (has) {
      reply.likes = reply.likes.filter((u) => String(u) !== myId);
    } else {
      reply.likes.push(req.user._id);
    }

    await challenge.save();
    const populated = await populateChallenge(challenge._id);

    const io = req.app.get("io");
    if (io) io.emit("challenge:update", { challenge: populated });

    return res.json({ challenge: populated });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed." });
  }
}

/* =========================================================
   LIKES (challenge)
========================================================= */
async function like(req, res) {
  try {
    const challengeId = req.params.id;
    const exists = await Challenge.exists({ _id: challengeId });
    if (!exists) return res.status(404).json({ error: "Not found." });

    const inserted = await ChallengeLike.updateOne(
      { challenge: challengeId, user: req.user._id },
      { $setOnInsert: { challenge: challengeId, user: req.user._id } },
      { upsert: true },
    );

    if (inserted.upsertedCount) {
      await Challenge.updateOne(
        { _id: challengeId },
        { $inc: { likeCount: 1 } },
      );
    }

    const io = req.app.get("io");
    if (io) io.emit("challenge:like", { id: challengeId });

    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Failed." });
  }
}

async function unlike(req, res) {
  try {
    const challengeId = req.params.id;
    const del = await ChallengeLike.deleteOne({
      challenge: challengeId,
      user: req.user._id,
    });

    if (del.deletedCount) {
      await Challenge.updateOne(
        { _id: challengeId },
        { $inc: { likeCount: -1 } },
      );
    }

    const io = req.app.get("io");
    if (io) io.emit("challenge:like", { id: challengeId });

    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Failed." });
  }
}

module.exports = {
  create,
  list,
  getOne,
  updateStatus,
  makePublic,
  submitSolution,
  reviewSubmission,
  comment,
  likeComment,
  replyComment,
  likeReply,
  remove,
  byUser,
  received,
  like,
  unlike,
};