const jwt = require("jsonwebtoken");
const User = require("../models/User");

function requireAuth(req, res, next) {
  const authorization = req.get("authorization");
  const match = typeof authorization === "string"
    ? authorization.match(/^Bearer\s+([^\s]+)$/i)
    : null;

  if (!match) {
    return res.status(401).json({ error: "Authentication required." });
  }

  let payload;
  try {
    payload = jwt.verify(match[1], process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "Invalid or expired token." });
  }

  if (!payload || typeof payload !== "object" || typeof payload.sub !== "string") {
    return res.status(401).json({ error: "Invalid or expired token." });
  }

  User.findById(payload.sub)
    .then((user) => {
      if (!user) {
        return res.status(401).json({ error: "Invalid or expired token." });
      }
      req.auth = { userId: user.id, role: user.role };
      next();
    })
    .catch(next);
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      return res.status(403).json({ error: "You do not have permission to perform this action." });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
