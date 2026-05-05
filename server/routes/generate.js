'use strict';

const express              = require('express');
const auth                 = require('../middleware/auth');
const { getDb }            = require('../db/client');
const { fetchFileContent } = require('../services/github');
const { generateTests }    = require('../services/testGenerator');

const router = express.Router({ mergeParams: true });

router.use(auth);

// POST /api/repos/:id/analyses/:aid/generate
// Body: { filePath: "src/utils.js" }
router.post('/', async (req, res) => {
  const { filePath } = req.body;
  if (!filePath) {
    return res.status(400).json({ error: 'filePath is required' });
  }

  const db = getDb();

  // Verify repo ownership
  const repo = db.prepare(
    'SELECT * FROM repos WHERE id = ? AND user_id = ?'
  ).get(req.params.id, req.user.id);
  if (!repo) return res.status(404).json({ error: 'Repo not found' });

  // Verify analysis belongs to this repo
  const analysis = db.prepare(
    'SELECT * FROM analyses WHERE id = ? AND repo_id = ?'
  ).get(req.params.aid, repo.id);
  if (!analysis) return res.status(404).json({ error: 'Analysis not found' });

  let fileContent;
  try {
    fileContent = await fetchFileContent(
      repo.owner, repo.name, filePath, req.githubToken
    );
  } catch (err) {
    return res.status(502).json({ error: 'Failed to fetch file from GitHub', detail: err.message });
  }

  let testCode;
  try {
    testCode = await generateTests(fileContent, filePath);
  } catch (err) {
    return res.status(502).json({ error: 'Failed to generate tests via Claude', detail: err.message });
  }

  res.json({ filePath, testCode });
});

module.exports = router;
