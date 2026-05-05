'use strict';

const express         = require('express');
const auth            = require('../middleware/auth');
const { getDb }       = require('../db/client');
const { runAnalysis } = require('../services/analysis');

const router = express.Router({ mergeParams: true });

router.use(auth);

// Resolve repo and verify ownership — attaches req.repo
function resolveRepo(req, res, next) {
  const db = getDb();
  const repo = db.prepare(
    'SELECT * FROM repos WHERE id = ? AND user_id = ?'
  ).get(req.params.id, req.user.id);
  if (!repo) return res.status(404).json({ error: 'Repo not found' });
  req.repo = repo;
  next();
}

// GET /api/repos/:id/analyses — list latest 20
router.get('/', resolveRepo, (req, res) => {
  const db = getDb();
  const analyses = db.prepare(
    `SELECT id, repo_id, triggered_by, status, total_files, tested_files,
            coverage_pct, error_msg, started_at, finished_at
     FROM analyses WHERE repo_id = ? ORDER BY id DESC LIMIT 20`
  ).all(req.repo.id);
  res.json({ analyses });
});

// POST /api/repos/:id/analyses — trigger synchronous analysis
router.post('/', resolveRepo, async (req, res) => {
  const db = getDb();

  const result = db.prepare(
    `INSERT INTO analyses (repo_id, triggered_by, status, started_at)
     VALUES (?, 'manual', 'pending', datetime('now'))`
  ).run(req.repo.id);

  const analysisId = result.lastInsertRowid;

  // Run synchronously — if this takes >60s the service will time out internally
  try {
    await runAnalysis(req.repo, analysisId, req.githubToken);
  } catch (err) {
    // runAnalysis already writes error status to DB; just surface it
    const analysis = db.prepare('SELECT * FROM analyses WHERE id = ?').get(analysisId);
    return res.status(500).json({ error: err.message, analysis });
  }

  const analysis = db.prepare('SELECT * FROM analyses WHERE id = ?').get(analysisId);
  res.status(201).json({ analysis });
});

// GET /api/repos/:id/analyses/:aid — get single analysis with full heatmap_json
router.get('/:aid', resolveRepo, (req, res) => {
  const db = getDb();
  const analysis = db.prepare(
    'SELECT * FROM analyses WHERE id = ? AND repo_id = ?'
  ).get(req.params.aid, req.repo.id);

  if (!analysis) return res.status(404).json({ error: 'Analysis not found' });

  // Parse heatmap_json before returning
  if (analysis.heatmap_json) {
    try { analysis.heatmap = JSON.parse(analysis.heatmap_json); } catch (_) {}
  }

  res.json({ analysis });
});

module.exports = router;
