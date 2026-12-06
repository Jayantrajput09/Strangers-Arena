const express = require("express");
const ctrl = require("../controllers/challengeController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

/* List / Get */
router.get("/", authMiddleware, ctrl.list);
router.get("/received", authMiddleware, ctrl.received);
router.get("/user/:userId", authMiddleware, ctrl.byUser);
router.get("/:id", authMiddleware, ctrl.getOne);

/* Create / Update */
router.post("/", authMiddleware, ctrl.create);
router.patch("/:id", authMiddleware, ctrl.updateStatus);
router.patch("/:id/public", authMiddleware, ctrl.makePublic);
router.delete("/:id", authMiddleware, ctrl.remove);

/* Submissions */
router.post("/:id/submit", authMiddleware, ctrl.submitSolution);
router.post("/:id/review", authMiddleware, ctrl.reviewSubmission);

/* Comments */
router.post("/:id/comment", authMiddleware, ctrl.comment);
router.post("/:id/comments/:commentId/like", authMiddleware, ctrl.likeComment);
router.post("/:id/comments/:commentId/reply", authMiddleware, ctrl.replyComment);
router.post(
  "/:id/comments/:commentId/replies/:replyId/like",
  authMiddleware,
  ctrl.likeReply,
);

/* Challenge Likes */
router.post("/:id/like", authMiddleware, ctrl.like);
router.delete("/:id/like", authMiddleware, ctrl.unlike);

module.exports = router;