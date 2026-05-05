CREATE TABLE IF NOT EXISTS users (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  github_id    INTEGER UNIQUE NOT NULL,
  github_login TEXT NOT NULL,
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS repos (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  owner          TEXT NOT NULL,
  name           TEXT NOT NULL,
  full_name      TEXT NOT NULL,
  default_branch TEXT NOT NULL DEFAULT 'main',
  webhook_secret TEXT,
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_id, full_name)
);

CREATE TABLE IF NOT EXISTS analyses (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  repo_id      INTEGER NOT NULL REFERENCES repos(id) ON DELETE CASCADE,
  triggered_by TEXT NOT NULL CHECK(triggered_by IN ('manual','webhook')),
  status       TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','running','done','error')),
  total_files  INTEGER,
  tested_files INTEGER,
  coverage_pct REAL,
  heatmap_json TEXT,
  error_msg    TEXT,
  started_at   TEXT NOT NULL DEFAULT (datetime('now')),
  finished_at  TEXT
);

CREATE TABLE IF NOT EXISTS alerts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  repo_id     INTEGER NOT NULL REFERENCES repos(id) ON DELETE CASCADE,
  analysis_id INTEGER REFERENCES analyses(id) ON DELETE SET NULL,
  channel     TEXT NOT NULL CHECK(channel IN ('slack','email')),
  destination TEXT NOT NULL,
  message     TEXT NOT NULL,
  sent_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS alert_configs (
  repo_id       INTEGER PRIMARY KEY REFERENCES repos(id) ON DELETE CASCADE,
  slack_webhook TEXT,
  email         TEXT,
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
