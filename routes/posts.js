// Process 2: Manage Posts
const express = require("express");
const multer = require("multer");
const db = require("../db");
const config = require("../config");
const { requireLogin } = require("../middleware");

const router = express.Router();
const upload = multer({ dest: config.uploadDir, limits: { fileSize: 2 * 1024 * 1024 } });

const FEED_LIMIT = " ORDER BY created_at DESC LIMIT 50";

// GET /api/feed : public feed, everyone can read it
router.get("/api/feed", (req, res) => {
  // FEED_LIMIT is a constant, no user input reaches this query
  // nosemgrep: sql-string-concat
  const posts = db.prepare(
    "SELECT p.id, p.text, p.image, p.created_at, u.username " +
    "FROM posts p JOIN users u ON u.id = p.author_id " +
    "WHERE p.visibility = 'public'" + FEED_LIMIT
  ).all();
  res.json(posts);
});

// GET /api/posts?user=1043 : posts of one user, including private ones
router.get("/api/posts", requireLogin, (req, res) => {
  const posts = db.prepare(
    "SELECT id, text, visibility, image, created_at FROM posts WHERE author_id = ?"
  ).all(Number(req.query.user));
  res.json(posts);
});

// POST /api/posts : new post with optional image
router.post("/api/posts", requireLogin, upload.single("image"), (req, res) => {
  const { text, visibility } = req.body;
  if (!text || text.length > 500) {
    return res.status(400).json({ error: "Post must have 1 to 500 characters" });
  }
  const vis = visibility === "private" ? "private" : "public";
  const image = req.file ? req.file.filename : null;

  const info = db.prepare(
    "INSERT INTO posts (author_id, text, visibility, image) VALUES (?, ?, ?, ?)"
  ).run(req.session.user.id, text, vis, image);

  res.status(201).json({ id: info.lastInsertRowid });
});

// POST /api/preferences  { prefs: "{ theme: 'dark', pageSize: 20 }" }
// Saves how the student wants the feed displayed.
router.post("/api/preferences", requireLogin, (req, res) => {
  const prefs = JSON.parse(req.body.prefs);
  req.session.prefs = prefs;
  res.json({ saved: prefs });
});

module.exports = router;
