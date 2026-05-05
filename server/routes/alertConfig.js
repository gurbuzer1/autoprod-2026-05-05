'use strict';

const express   = require('express');
const auth      = require('../middleware/auth');
const { getDb } = require('../db/client');

const router = express.Router({ mergeParams: true });

router.use(auth);

function resolveRepo(req, res, next) {
  const db = getDb();
  const repo = db.prepare(
    'SELECT * FROM repos WHERE id = ? AND user_id = ?'
  ).get(req.params.id, req.user.id);
  if (!repo) return res.status(404).json({ error: 'Repo not found' });
  req.repo = repo;
  next();
}

// GET /api/repos/:id/alert-config
router.get('/', resolveRepo, (req, res) => {
  const db = getDb();
  const config = db.prepare(
    'SELECT slack_webhook, email, updated_at FROM alert_configs WHERE repo_id = ?'
  ).get(req.repo.id);
  res.json({ config: config || null });
});

// PUT /api/repos/:id/alert-config
router.put('/', resolveRepo, (req, res) => {
  const { slackWebhook, email } = req.body;
  const db = getDb();

  db.prepare(
    `INSERT INTO alert_configs (repo_id, slack_webhook, email, updated_at)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(repo_id) DO UPDATE SET
       slack_webhook = excluded.slack_webhook,
       email         = excluded.email,
       updated_at    = excluded.updated_at`
  ).run(req.repo.id, slackWebhook || null, email || null);

  const config = db.prepare(
    'SELECT slack_webhook, email, updated_at FROM alert_configs WHERE repo_id = ?'
  ).get(req.repo.id);

  res.json({ config });
});

module.exports = router;
