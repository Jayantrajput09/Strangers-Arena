const mongoose = require("mongoose");

const replySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, maxlength: 500 },
    createdAt: { type: Date, default: Date.now },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { _id: true },
);

const commentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, maxlength: 800 },
    createdAt: { type: Date, default: Date.now },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    replies: { type: [replySchema], default: [] },
  },
  { _id: true },
);

const submissionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, maxlength: 5000 },
    link: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "invalid", "wrong"],
      default: "pending",
    },
    feedback: { type: String, default: "", maxlength: 1000 },
    submittedAt: { type: Date, default: Date.now },
    reviewedAt: { type: Date, default: null },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { _id: true },
);

const challengeSchema = new mongoose.Schema(
  {
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    targetUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, maxlength: 2000 },
    skill: { type: String, required: true },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard", "Expert"],
      default: "Medium",
    },
    xp: { type: Number, required: true, default: 100 },
    timeLimit: { type: String, default: "24 hours" },
    isPublic: { type: Boolean, default: true },
    madePublicByTarget: { type: Boolean, default: false },
    status: {
      type: String,
      enum: [
        "open",
        "pending",
        "active",
        "submitted",
        "completed",
        "rejected",
        "expired",
      ],
      default: "open",
      index: true,
    },
    likeCount: { type: Number, default: 0 },
    comments: { type: [commentSchema], default: [] },
    submissions: { type: [submissionSchema], default: [] },
    tags: { type: [String], default: [] },
    acceptedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

challengeSchema.index({ isPublic: 1, createdAt: -1 });
challengeSchema.index({ creator: 1, createdAt: -1 });

module.exports = mongoose.model("Challenge", challengeSchema);