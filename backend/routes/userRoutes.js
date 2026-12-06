const express = require("express");
const ctrl = require("../controllers/userController");
const authMiddleware = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const router = express.Router();

router.get("/", authMiddleware, ctrl.listUsers);
router.get("/me/interests-pool", authMiddleware, ctrl.getInterestPool);
router.get("/vibe-match", authMiddleware, ctrl.vibeMatch);
router.get("/roulette", authMiddleware, ctrl.roulette);
router.get("/:id", authMiddleware, ctrl.getUser);
router.patch("/me", authMiddleware, ctrl.updateMe);
router.patch("/me/interests", authMiddleware, ctrl.updateInterests);
router.post(
  "/me/avatar",
  authMiddleware,
  upload.single("avatar"),
  ctrl.uploadAvatar,
);
router.post("/me/xp", authMiddleware, ctrl.awardXp);

module.exports = router;