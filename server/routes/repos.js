'use strict';

const express    = require('express');
const auth       = require('../middleware/auth');
const { getDb }  = require('../db/client');
const { generateWebhookSecret } = require('../services/tokenCrypto');

const router = express.Router();

// All repo routes require auth
router.use(auth);

// GET /api/repos — list user's repos
router.get('/', (req, res) => {
  const db = getDb();
  const repos = db.prepare(
    'SELECT * FROM repos WHERE user_id = ? ORDER BY created_at DESC'
  ).all(req.user.id);
  res.json({ repos });
});

// IMPORTANT: by-slug MUST be registered before /:id
// GET /api/repos/by-slug?owner=X&repo=Y
router.get('/by-slug', (req, res) => {
  const { owner, repo } = req.query;
  if (!owner || !repo) {
    return res.status(400).json({ error: 'owner and repo query params required' });
  }

  const db = getDb();
  const fullName = `${owner}/${repo}`;
  const row = db.prepare(
    'SELECT * FROM repos WHERE user_id = ? AND full_name = ?'
  ).get(req.user.id, fullName);

  if (!row) return res.status(404).json({ error: 'Repo not found' });
  res.json({ repo: row });
});

// POST /api/repos — register a repo
router.post('/', (req, res) => {
  const { owner, name, default_branch = 'main' } = req.body;
  if (!owner || !name) {
    return res.status(400).json({ error: 'owner and name are required' });
  }

  const db = getDb();
  const fullName = `${owner}/${name}`;
  const webhookSecret = generateWebhookSecret();

  try {
    const result = db.prepare(
      `INSERT INTO repos (user_id, owner, name, full_name, default_branch, webhook_secret)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(req.user.id, owner, name, fullName, default_branch, webhookSecret);

    const repo = db.prepare('SELECT * FROM repos WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ repo });
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'Repo already registered' });
    }
    throw err;
  }
});

// GET /api/repos/:id — get single repo
router.get('/:id', (req, res) => {
  const db = getDb();
  const repo = db.prepare(
    'SELECT * FROM repos WHERE id = ? AND user_id = ?'
  ).get(req.params.id, req.user.id);

  if (!repo) return res.status(404).json({ error: 'Repo not found' });
  res.json({ repo });
});

// DELETE /api/repos/:id — remove repo
router.delete('/:id', (req, res) => {
  const db = getDb();
  const repo = db.prepare(
    'SELECT * FROM repos WHERE id = ? AND user_id = ?'
  ).get(req.params.id, req.user.id);

  if (!repo) return res.status(404).json({ error: 'Repo not found' });

  db.prepare('DELETE FROM repos WHERE id = ?').run(repo.id);
  res.json({ message: 'Repo deleted' });
});

module.exports = router;
