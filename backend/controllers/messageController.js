const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const User = require("../models/User");
const Follow = require("../models/Follow");

const ALLOWED_EMOJIS = ["❤️", "😂", "😮", "😢", "👍", "🔥"];

async function listConversations(req, res) {
  try {
    const convs = await Conversation.find({ participants: req.user._id })
      .sort({ lastMessageAt: -1 })
      .populate("participants", "-passwordHash");

    const ids = convs.map((c) => c._id);
    const messages = await Message.find({ conversation: { $in: ids } })
      .sort({ createdAt: 1 })
      .limit(500);

    const grouped = {};
    for (const m of messages) {
      const key = String(m.conversation);
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(m.toObject());
    }

    return res.json({
      conversations: convs.map((c) => ({
        id: c._id,
        participants: c.participants.map((p) => p.toPublic()),
        lastMessageAt: c.lastMessageAt,
        messages: grouped[String(c._id)] || [],
      })),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed." });
  }
}

async function createConversation(req, res) {
  try {
    const { otherUserId } = req.body || {};
    if (!otherUserId)
      return res.status(400).json({ error: "otherUserId required." });
    if (String(otherUserId) === String(req.user._id))
      return res.status(400).json({ error: "Cannot message yourself." });

    const other = await User.findById(otherUserId);
    if (!other) return res.status(404).json({ error: "User not found." });

    const privacy = other.dmPrivacy || "everyone";
    if (privacy === "nobody")
      return res.status(403).json({ error: "This user does not accept DMs." });

    if (privacy === "followers") {
      const theyFollowMe = await Follow.exists({
        follower: otherUserId,
        following: req.user._id,
      });
      const existingConv = await Conversation.findOne({
        participants: { $all: [req.user._id, otherUserId] },
      });
      if (!theyFollowMe && !existingConv)
        return res
          .status(403)
          .json({ error: "This user only allows DMs from followers." });
    }

    const sorted = [String(req.user._id), String(otherUserId)].sort();

    let conv = await Conversation.findOne({ participants: { $all: sorted } });
    if (!conv)
      conv = await Conversation.create({
        participants: sorted,
        lastMessageAt: new Date(),
      });

    const populated = await Conversation.findById(conv._id).populate(
      "participants",
      "-passwordHash",
    );

    return res.json({
      conversation: {
        id: populated._id,
        participants: populated.participants.map((p) => p.toPublic()),
        lastMessageAt: populated.lastMessageAt,
        messages: [],
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed." });
  }
}

async function getMessages(req, res) {
  try {
    const conv = await Conversation.findById(req.params.id);
    if (!conv) return res.status(404).json({ error: "Not found." });

    const isMember = conv.participants.some(
      (p) => String(p) === String(req.user._id),
    );
    if (!isMember) return res.status(403).json({ error: "Not allowed." });

    const messages = await Message.find({ conversation: conv._id }).sort({
      createdAt: 1,
    });

    return res.json({ messages: messages.map((m) => m.toObject()) });
  } catch {
    return res.status(500).json({ error: "Failed." });
  }
}

async function sendMessage(req, res) {
  try {
    const { text } = req.body || {};
    if (!text || !text.trim())
      return res.status(400).json({ error: "Message is empty." });

    const conv = await Conversation.findById(req.params.id);
    if (!conv) return res.status(404).json({ error: "Not found." });

    const isMember = conv.participants.some(
      (p) => String(p) === String(req.user._id),
    );
    if (!isMember) return res.status(403).json({ error: "Not allowed." });

    const message = await Message.create({
      conversation: conv._id,
      sender: req.user._id,
      text: text.trim().slice(0, 2000),
      readBy: [req.user._id],
      reactions: [],
    });

    conv.lastMessageAt = new Date();
    await conv.save();

    const io = req.app.get("io");
    if (io) {
      const payload = {
        conversationId: String(conv._id),
        message: message.toObject(),
      };
      for (const participantId of conv.participants) {
        io.to(`user:${participantId}`).emit("message:new", payload);
      }
    }

    return res.json({ message: message.toObject() });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed." });
  }
}

async function markRead(req, res) {
  try {
    const conv = await Conversation.findById(req.params.id);
    if (!conv) return res.status(404).json({ error: "Not found." });

    const isMember = conv.participants.some(
      (p) => String(p) === String(req.user._id),
    );
    if (!isMember) return res.status(403).json({ error: "Not allowed." });

    await Message.updateMany(
      { conversation: conv._id, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } },
    );

    const io = req.app.get("io");
    if (io) {
      for (const participantId of conv.participants) {
        io.to(`user:${participantId}`).emit("message:read", {
          conversationId: String(conv._id),
          readerId: String(req.user._id),
        });
      }
    }

    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Failed." });
  }
}

/* ---------- React to a message ---------- */
async function reactToMessage(req, res) {
  try {
    const { emoji } = req.body || {};
    if (!emoji || typeof emoji !== "string")
      return res.status(400).json({ error: "emoji required." });
    if (!ALLOWED_EMOJIS.includes(emoji))
      return res.status(400).json({ error: "Unsupported emoji." });

    const message = await Message.findById(req.params.messageId);
    if (!message) return res.status(404).json({ error: "Message not found." });

    const conv = await Conversation.findById(message.conversation);
    if (!conv) return res.status(404).json({ error: "Conversation not found." });

    const isMember = conv.participants.some(
      (p) => String(p) === String(req.user._id),
    );
    if (!isMember) return res.status(403).json({ error: "Not allowed." });

    /* Remove existing reaction by this user */
    const existingIdx = message.reactions.findIndex(
      (r) => String(r.user) === String(req.user._id),
    );
    const existing = existingIdx !== -1 ? message.reactions[existingIdx] : null;

    if (existing && existing.emoji === emoji) {
      /* Same emoji → toggle off */
      message.reactions.splice(existingIdx, 1);
    } else if (existing) {
      /* Different emoji → replace */
      message.reactions[existingIdx].emoji = emoji;
    } else {
      /* New reaction */
      message.reactions.push({ user: req.user._id, emoji });
    }

    await message.save();

    const io = req.app.get("io");
    if (io) {
      const payload = {
        conversationId: String(conv._id),
        messageId: String(message._id),
        reactions: message.reactions.map((r) => ({
          user: String(r.user),
          emoji: r.emoji,
        })),
      };
      for (const participantId of conv.participants) {
        io.to(`user:${participantId}`).emit("message:reaction", payload);
      }
    }

    return res.json({ message: message.toObject() });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed." });
  }
}

module.exports = {
  listConversations,
  createConversation,
  getMessages,
  sendMessage,
  markRead,
  reactToMessage,
};