'use strict';

const { jwtVerify } = require('jose');
const { getDb }     = require('../db/client');

async function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header' });
  }

  const token = authHeader.slice(7);

  if (!process.env.NEXTAUTH_SECRET) {
    return res.status(500).json({ error: 'Server misconfiguration: NEXTAUTH_SECRET not set' });
  }

  let payload;
  try {
    const secret = new TextEncoder().encode(process.env.NEXTAUTH_SECRET);
    ({ payload } = await jwtVerify(token, secret));
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token', detail: err.message });
  }

  // next-auth encodes GitHub user ID in sub (as string)
  const githubId = parseInt(payload.sub, 10);
  if (!githubId || isNaN(githubId)) {
    return res.status(401).json({ error: 'Token missing GitHub user ID (sub)' });
  }

  // Derive github_login: next-auth may put it in payload.login, payload.name, or fall back to id string
  const githubLogin =
    payload.login ||
    payload.name  ||
    payload.preferred_username ||
    String(githubId);

  const db = getDb();

  // Upsert user — INSERT OR IGNORE means we keep original created_at
  db.prepare(
    'INSERT OR IGNORE INTO users (github_id, github_login) VALUES (?, ?)'
  ).run(githubId, githubLogin);

  // Update login in case it changed
  db.prepare(
    'UPDATE users SET github_login = ? WHERE github_id = ?'
  ).run(githubLogin, githubId);

  const user = db.prepare('SELECT * FROM users WHERE github_id = ?').get(githubId);

  req.user         = user;
  req.githubToken  = payload.accessToken || null; // next-auth may forward the access token
  next();
}

module.exports = authMiddleware;
