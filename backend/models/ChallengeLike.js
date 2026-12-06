const mongoose = require("mongoose");

const likeSchema = new mongoose.Schema(
  {
    challenge: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Challenge",
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  { timestamps: true },
);

likeSchema.index({ challenge: 1, user: 1 }, { unique: true });

module.exports = mongoose.model("ChallengeLike", likeSchema);