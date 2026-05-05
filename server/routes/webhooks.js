'use strict';

const express         = require('express');
const crypto          = require('crypto');
const { getDb }       = require('../db/client');
const { runAnalysis } = require('../services/analysis');
const { sendSlackAlert, sendEmailAlert } = require('../services/notifier');

const router = express.Router();

// NOTE: this route uses express.raw() — mounted in index.js with raw body parser
// POST /api/webhooks/github/:repoId
router.post('/:repoId', async (req, res) => {
  const db   = getDb();
  const repo = db.prepare('SELECT * FROM repos WHERE id = ?').get(req.params.repoId);

  if (!repo) {
    return res.status(404).json({ error: 'Repo not found' });
  }

  // HMAC-SHA256 verification
  const sig = req.headers['x-hub-signature-256'];
  if (!sig || !repo.webhook_secret) {
    console.warn(`[webhook] Missing signature or webhook_secret for repo ${repo.id}`);
    return res.status(401).json({ error: 'Missing webhook signature' });
  }

  const rawBody = req.body; // Buffer — requires express.raw()
  const expected = 'sha256=' + crypto
    .createHmac('sha256', repo.webhook_secret)
    .update(rawBody)
    .digest('hex');

  let sigOk = false;
  try {
    sigOk = crypto.timingSafeEqual(
      Buffer.from(sig),
      Buffer.from(expected)
    );
  } catch (_) {
    sigOk = false;
  }

  if (!sigOk) {
    console.warn(`[webhook] Signature mismatch for repo ${repo.id}. Got: ${sig}`);
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }

  // Only act on push events
  const event = req.headers['x-github-event'];
  if (event !== 'push') {
    return res.json({ message: `Ignored event: ${event}` });
  }

  let payload;
  try {
    payload = JSON.parse(rawBody.toString('utf8'));
  } catch (err) {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }

  // Only run analysis on pushes to the default branch
  const pushedRef = payload.ref || '';
  const defaultRef = `refs/heads/${repo.default_branch}`;
  if (pushedRef !== defaultRef) {
    return res.json({ message: `Ignored push to ${pushedRef}` });
  }

  // Acknowledge immediately, run analysis async
  res.json({ message: 'Webhook received, analysis queued' });

  // Create analysis record
  const result = db.prepare(
    `INSERT INTO analyses (repo_id, triggered_by, status, started_at)
     VALUES (?, 'webhook', 'pending', datetime('now'))`
  ).run(repo.id);
  const analysisId = result.lastInsertRowid;

  try {
    await runAnalysis(repo, analysisId, null);

    const analysis = db.prepare('SELECT * FROM analyses WHERE id = ?').get(analysisId);

    // Send alerts if configured
    const config = db.prepare(
      'SELECT * FROM alert_configs WHERE repo_id = ?'
    ).get(repo.id);

    if (config) {
      const message =
        `VibeGuard: ${repo.full_name} — coverage ${(analysis.coverage_pct || 0).toFixed(1)}% ` +
        `(${analysis.tested_files}/${analysis.total_files} files have tests)`;

      if (config.slack_webhook) {
        await sendSlackAlert(config.slack_webhook, message).catch(e =>
          console.error('[webhook] Slack alert failed:', e.message)
        );
        db.prepare(
          `INSERT INTO alerts (repo_id, analysis_id, channel, destination, message)
           VALUES (?, ?, 'slack', ?, ?)`
        ).run(repo.id, analysisId, config.slack_webhook, message);
      }

      if (config.email) {
        await sendEmailAlert(config.email, message).catch(e =>
          console.error('[webhook] Email alert failed:', e.message)
        );
        db.prepare(
          `INSERT INTO alerts (repo_id, analysis_id, channel, destination, message)
           VALUES (?, ?, 'email', ?, ?)`
        ).run(repo.id, analysisId, config.email, message);
      }
    }
  } catch (err) {
    console.error(`[webhook] Analysis ${analysisId} failed:`, err.message);
  }
});

module.exports = router;
