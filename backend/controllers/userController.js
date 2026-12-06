const mongoose = require("mongoose");
const User = require("../models/User");
const { INTEREST_POOL } = require("../data/interests");

/* ---------- List all users ---------- */
async function listUsers(_req, res) {
  try {
    const users = await User.find().sort({ createdAt: -1 }).limit(500);
    return res.json({ users: users.map((u) => u.toPublic()) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to load users." });
  }
}

/* ---------- Get single user ---------- */
async function getUser(req, res) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found." });
    return res.json({ user: user.toPublic() });
  } catch {
    return res.status(500).json({ error: "Failed to load user." });
  }
}

/* ---------- Update me ---------- */
async function updateMe(req, res) {
  try {
    const allowed = [
      "name", "avatar", "profilePhoto", "title", "qualification", "field",
      "location", "bio", "skills", "dmPrivacy", "isPrivate", "isOnline",
    ];
    const patch = {};
    for (const key of allowed) {
      if (key in req.body) patch[key] = req.body[key];
    }
    Object.assign(req.user, patch);
    await req.user.save();
    return res.json({ user: req.user.toPublic() });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Update failed." });
  }
}

/* ---------- Upload avatar ---------- */
async function uploadAvatar(req, res) {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded." });

    const relPath = `/uploads/avatars/${req.file.filename}`;
    const fullUrl = `${process.env.PUBLIC_URL || ""}${relPath}`;

    req.user.avatar = fullUrl;
    await req.user.save();
    return res.json({ user: req.user.toPublic() });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Upload failed." });
  }
}

/* ---------- Award XP ---------- */
async function awardXp(req, res) {
  try {
    const { amount = 0, stats = {} } = req.body || {};
    let { xp, level } = req.user;
    xp = Math.max(0, xp + Number(amount));

    const xpForLevel = (lvl) => 500 + (lvl - 1) * 250;
    let leveledUp = false;
    while (xp >= xpForLevel(level)) {
      xp -= xpForLevel(level);
      level += 1;
      leveledUp = true;
    }

    req.user.xp = xp;
    req.user.level = level;

    if (stats && typeof stats === "object") {
      const current = req.user.stats?.toObject?.() || req.user.stats || {};
      req.user.stats = { ...current, ...stats };
      req.user.markModified("stats");
    }

    await req.user.save();
    return res.json({ user: req.user.toPublic(), leveledUp, newLevel: level });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Award failed." });
  }
}

/* ---------- Interests pool ---------- */
function getInterestPool(_req, res) {
  return res.json({ pool: INTEREST_POOL });
}

/* ---------- Update interests ---------- */
async function updateInterests(req, res) {
  try {
    const { music = [], gaming = [], coding = [], movies = [] } = req.body || {};

    const sanitize = (arr, key) => {
      const pool = new Set(INTEREST_POOL[key] || []);
      return Array.isArray(arr)
        ? [...new Set(arr)].filter((x) => pool.has(x)).slice(0, 12)
        : [];
    };

    req.user.interests = {
      music: sanitize(music, "music"),
      gaming: sanitize(gaming, "gaming"),
      coding: sanitize(coding, "coding"),
      movies: sanitize(movies, "movies"),
    };

    req.user.markModified("interests");
    await req.user.save();

    return res.json({ user: req.user.toPublic() });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to update interests." });
  }
}

/* ---------- Vibe Match ---------- */
async function vibeMatch(req, res) {
  try {
    const me = req.user;
    const others = await User.find({ _id: { $ne: me._id } }).limit(200);
    const meInterests = me.interests || {};

    const scored = others.map((u) => {
      const theirs = u.interests || {};
      let score = 0;
      const shared = { music: [], gaming: [], coding: [], movies: [] };

      for (const cat of ["music", "gaming", "coding", "movies"]) {
        const mine = new Set(meInterests[cat] || []);
        const theirList = theirs[cat] || [];
        const common = theirList.filter((x) => mine.has(x));
        shared[cat] = common;
        score += Math.min(25, (common.length / 3) * 25);
      }

      return { user: u.toPublic(), score: Math.round(score), shared };
    });

    const filtered = scored
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 50);

    return res.json({ matches: filtered });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Vibe match failed." });
  }
}

/* ---------- Roulette ---------- */
async function roulette(req, res) {
  try {
    const excludeIds = [req.user._id];

    if (req.query.exclude) {
      const extras = String(req.query.exclude).split(",").filter(Boolean);
      for (const id of extras) {
        try {
          excludeIds.push(new mongoose.Types.ObjectId(id));
        } catch {}
      }
    }

    const [random] = await User.aggregate([
      { $match: { _id: { $nin: excludeIds } } },
      { $sample: { size: 1 } },
    ]);

    if (!random)
      return res
        .status(404)
        .json({ error: "No strangers left. Come back later." });

    const doc = await User.findById(random._id);
    return res.json({ user: doc.toPublic() });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Roulette failed." });
  }
}

module.exports = {
  listUsers,
  getUser,
  updateMe,
  uploadAvatar,
  awardXp,
  getInterestPool,
  updateInterests,
  vibeMatch,
  roulette,
};