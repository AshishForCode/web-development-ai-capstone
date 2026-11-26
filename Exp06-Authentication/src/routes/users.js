const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

router.use(requireAuth, requireRole("admin"));

router.get("/", asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ users: users.map((user) => user.toSafeJSON()) });
}));

router.delete("/:id", asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "User ID must be a valid ObjectId." });
  }
  if (new mongoose.Types.ObjectId(req.params.id).equals(req.auth.userId)) {
    return res.status(400).json({ error: "You cannot delete your own account." });
  }

  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) {
    return res.status(404).json({ error: "User not found." });
  }
  res.status(204).end();
}));

module.exports = router;
