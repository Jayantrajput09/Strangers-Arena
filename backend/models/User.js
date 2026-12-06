const mongoose = require("mongoose");

/* ---------- Sub-schemas ---------- */

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    level: { type: Number, default: 1, min: 1, max: 10 },
    progress: { type: Number, default: 0, min: 0, max: 100 },
  },
  { _id: false },
);

const badgeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    icon: { type: String, default: "🏆" },
    earnedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

/* ---------- User ---------- */

const userSchema = new mongoose.Schema(
  {
    /* Identity */
    name: { type: String, required: true, trim: true },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      minlength: 3,
      maxlength: 20,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    /* Security — bcrypt hash, NEVER plaintext */
    passwordHash: { type: String, required: true },

    /* Profile */
    avatar: { type: String, default: "" },
    profilePhoto: { type: String, default: "" }, // legacy alias
    bio: { type: String, default: "", maxlength: 240 },
    title: { type: String, default: "New Challenger" },
    qualification: { type: String, default: "" },
    field: { type: String, default: "" },
    location: { type: String, default: "" },

    /* Skills & badges */
    skills: { type: [skillSchema], default: [] },
    badges: { type: [badgeSchema], default: [] },

    /* Progression */
    level: { type: Number, default: 1 },
    xp: { type: Number, default: 0 },
    reputation: { type: Number, default: 0 },
    streak: { type: Number, default: 0 },
    challengesCompleted: { type: Number, default: 0 },
    challengesCreated: { type: Number, default: 0 },

    /* Nested stats (used by frontend Dashboard) */
    stats: {
      solved: { type: Number, default: 0 },
      created: { type: Number, default: 0 },
      won: { type: Number, default: 0 },
      lost: { type: Number, default: 0 },
    },

    /* Vibe Match interests */
    interests: {
      music: { type: [String], default: [] },
      gaming: { type: [String], default: [] },
      coding: { type: [String], default: [] },
      movies: { type: [String], default: [] },
    },

    /* Privacy & presence */
    dmPrivacy: {
      type: String,
      enum: ["everyone", "followers", "nobody"],
      default: "everyone",
    },
    isPrivate: { type: Boolean, default: false },
    isOnline: { type: Boolean, default: true },
    lastSeenAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

userSchema.index({ xp: -1 });
userSchema.index({ reputation: -1 });

/* Strip sensitive fields + auto-generate initials */
userSchema.methods.toPublic = function () {
  const obj = this.toObject({ virtuals: false });
  delete obj.passwordHash;
  delete obj.__v;
  delete obj.profilePhoto;

  obj.id = String(obj._id);
  if (!obj.avatar && this.profilePhoto) obj.avatar = this.profilePhoto;

  obj.initials =
    (obj.name || "??")
      .trim()
      .split(/\s+/)
      .map((p) => p[0])
      .filter(Boolean)
      .join("")
      .slice(0, 2)
      .toUpperCase() || "??";

  return obj;
};

module.exports = mongoose.model("User", userSchema);