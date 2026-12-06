const express = require("express");
const ctrl = require("../controllers/followController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/all", authMiddleware, ctrl.allFollows);
router.get("/:userId/followers", authMiddleware, ctrl.followers);
router.get("/:userId/following", authMiddleware, ctrl.following);
router.post("/:userId", authMiddleware, ctrl.follow);
router.delete("/:userId", authMiddleware, ctrl.unfollow);

module.exports = router;