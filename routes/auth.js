// Process 1: Authenticate
const express = require("express");
const db = require("../db");

const router = express.Router();

// POST /api/login  { username, password }
router.post("/api/login", (req, res) => {
  const { username, password } = req.body;

  const user = db.prepare(
    "SELECT id, username, role FROM users WHERE username = ? AND password = ?"
  ).get(username, password);

  if (!user) {
    return res.status(401).json({ error: "Invalid username or password" });
  }

  req.session.regenerate(() => {
    req.session.user = user;
    res.json({ id: user.id, username: user.username, role: user.role });
  });
});

// GET /api/me
router.get("/api/me", (req, res) => {
  res.json(req.session.user || null);
});

// POST /api/logout
router.post("/api/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

module.exports = router;
