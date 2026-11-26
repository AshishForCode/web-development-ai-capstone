const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { requireAuth } = require("../middleware/auth");
const { validateCredentials } = require("../validation");

const router = express.Router();

function createToken(user) {
  return jwt.sign({}, process.env.JWT_SECRET, {
    subject: user.id,
    expiresIn: "1h"
  });
}

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

router.post("/register", asyncHandler(async (req, res) => {
  validateCredentials(req.body, true);
  const email = req.body.email.trim().toLowerCase();
  if (await User.exists({ email })) {
    return res.status(409).json({
      error: "An account with this email already exists.",
      fields: { email: "This email is already registered." }
    });
  }

  const passwordHash = await bcrypt.hash(req.body.password, 12);
  let user;
  try {
    user = await User.create({
      name: req.body.name.trim(),
      email,
      passwordHash
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        error: "An account with this email already exists.",
        fields: { email: "This email is already registered." }
      });
    }
    throw error;
  }

  res.status(201).json({ user: user.toSafeJSON(), token: createToken(user) });
}));

router.post("/login", asyncHandler(async (req, res) => {
  validateCredentials(req.body, false);
  const email = req.body.email.trim().toLowerCase();
  const user = await User.findOne({ email }).select("+passwordHash");
  const passwordMatches = user
    ? await bcrypt.compare(req.body.password, user.passwordHash)
    : false;

  if (!passwordMatches) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  res.json({ user: user.toSafeJSON(), token: createToken(user) });
}));

router.get("/me", requireAuth, asyncHandler(async (req, res) => {
  const user = await User.findById(req.auth.userId);
  if (!user) {
    return res.status(401).json({ error: "Invalid or expired token." });
  }
  res.json({ user: user.toSafeJSON() });
}));

module.exports = router;
