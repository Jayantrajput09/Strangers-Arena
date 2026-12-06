const express = require("express");
const ctrl = require("../controllers/messageController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/conversations", authMiddleware, ctrl.listConversations);
router.post("/conversations", authMiddleware, ctrl.createConversation);
router.get(
  "/conversations/:id/messages",
  authMiddleware,
  ctrl.getMessages,
);
router.post(
  "/conversations/:id/messages",
  authMiddleware,
  ctrl.sendMessage,
);
router.post("/conversations/:id/read", authMiddleware, ctrl.markRead);
router.post(
  "/messages/:messageId/react",
  authMiddleware,
  ctrl.reactToMessage,
);

module.exports = router;