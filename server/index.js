'use strict';

require('dotenv').config();

const express    = require('express');
const cors       = require('cors');
const { getDb }  = require('./db/client');

// Route modules
const meRouter          = require('./routes/me');
const reposRouter       = require('./routes/repos');
const analysesRouter    = require('./routes/analyses');
const generateRouter    = require('./routes/generate');
const webhooksRouter    = require('./routes/webhooks');
const alertConfigRouter = require('./routes/alertConfig');

const app  = express();
const PORT = process.env.PORT || 3001;

// ── CORS ──────────────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// ── Webhook route: raw body BEFORE json middleware ────────────────────────────
// express.raw captures the raw Buffer so HMAC-SHA256 verification works.
app.use('/api/webhooks', express.raw({ type: '*/*' }), webhooksRouter);

// ── Standard JSON body parser for all other routes ───────────────────────────
app.use(express.json());

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

// ── API routes ────────────────────────────────────────────────────────────────
app.use('/api/me',   meRouter);
app.use('/api/repos', reposRouter);

// Nested analyses and generate routes (mergeParams: true in those routers)
app.use('/api/repos/:id/analyses/:aid/generate', generateRouter);
app.use('/api/repos/:id/analyses',               analysesRouter);
app.use('/api/repos/:id/alert-config',           alertConfigRouter);

// ── Global error handler ──────────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('[error]', err.message, err.stack);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// ── Boot ──────────────────────────────────────────────────────────────────────
// Initialise DB (creates tables if needed) before accepting requests.
getDb();

app.listen(PORT, () => {
  console.log(`VibeGuard API listening on port ${PORT}`);
});

module.exports = app; // for testing
