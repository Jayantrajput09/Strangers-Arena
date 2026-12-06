const Follow = require("../models/Follow");
const User = require("../models/User");

async function follow(req, res) {
  try {
    const targetId = req.params.userId;
    if (targetId === String(req.user._id))
      return res.status(400).json({ error: "You cannot follow yourself." });

    const exists = await User.exists({ _id: targetId });
    if (!exists) return res.status(404).json({ error: "User not found." });

    await Follow.updateOne(
      { follower: req.user._id, following: targetId },
      { $setOnInsert: { follower: req.user._id, following: targetId } },
      { upsert: true },
    );

    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Follow failed." });
  }
}

async function unfollow(req, res) {
  try {
    await Follow.deleteOne({
      follower: req.user._id,
      following: req.params.userId,
    });
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Unfollow failed." });
  }
}

async function followers(req, res) {
  try {
    const rows = await Follow.find({ following: req.params.userId }).populate(
      "follower",
      "-passwordHash",
    );
    return res.json({
      users: rows.map((r) => r.follower?.toPublic()).filter(Boolean),
    });
  } catch {
    return res.status(500).json({ error: "Failed." });
  }
}

async function following(req, res) {
  try {
    const rows = await Follow.find({ follower: req.params.userId }).populate(
      "following",
      "-passwordHash",
    );
    return res.json({
      users: rows.map((r) => r.following?.toPublic()).filter(Boolean),
    });
  } catch {
    return res.status(500).json({ error: "Failed." });
  }
}

async function allFollows(_req, res) {
  try {
    const rows = await Follow.find().select("follower following");
    return res.json({
      follows: rows.map((r) => ({
        follower: String(r.follower),
        following: String(r.following),
      })),
    });
  } catch {
    return res.status(500).json({ error: "Failed." });
  }
}

module.exports = { follow, unfollow, followers, following, allFollows };