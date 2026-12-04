// Process 3: Moderate Posts
const express = require("express");
const { execFile } = require("child_process"); 
const db = require("../db");
const config = require("../config");
const email = require("../services/email");
const { requireLogin } = require("../middleware");

const router = express.Router();

// DELETE /api/posts/:id : moderators remove posts that break the rules
router.delete("/api/posts/:id", requireLogin, (req, res) => {
  const post = db.prepare("SELECT * FROM posts WHERE id = ?").get(req.params.id);
  if (!post) {
    return res.status(404).json({ error: "Post not found" });
  }

  db.prepare("DELETE FROM posts WHERE id = ?").run(post.id);

  const author = db.prepare("SELECT username, email FROM users WHERE id = ?").get(post.author_id);
  email.notifyRemoval(author, post);

  res.json({ deleted: post.id });
});

// POST /api/log  { moderator, action, postId }
// The moderator page calls this after a delete to write the audit log.
router.post("/api/log", requireLogin, (req, res) => {
  const { moderator, action, postId } = req.body;
  db.prepare(
    "INSERT INTO log (moderator, action, post_id) VALUES (?, ?, ?)"
  ).run(moderator, action, postId);
  res.status(201).json({ ok: true });
});

// GET /api/admin/health?host=api.sendgrid.com
// Checks that the email service host resolves.
router.get("/api/admin/health", requireLogin, (req, res) => {
  const host = req.query.host || config.emailHost;
  execFile("nslookup", [host], (err, stdout) => {
    if (err) {
      return res.status(500).json({ healthy: false });
    }
    res.json({ healthy: true, output: stdout });
  });
});

module.exports = router;
