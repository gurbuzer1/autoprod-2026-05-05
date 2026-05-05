# PRODUCT.md — VibeGuard Full Specification

Auto-generated: 2026-05-05

---

## Idea

**NAME:** VibeGuard
**TAGLINE:** Instant test coverage auditor and auto-fixer for AI-generated codebases
**TARGET_USER:** Solo developers and small teams who shipped a vibe-coded web app using Cursor, Claude Code, or Lovable and are now hitting mysterious production bugs they cannot diagnose
**CORE_PROBLEM:** 63% of developers spend more time debugging AI-generated code than writing it themselves, and most vibe-coded apps ship with near-zero test coverage because AI coding agents optimise for generating features, not verifying them. Developers have no fast way to audit what is actually untested and get runnable tests generated in the same natural-language style they used to build the app.

**MVP_FEATURES:**
1. Paste-in or connect a GitHub repo: VibeGuard statically analyses the codebase, maps every function and route, and renders a visual coverage heatmap showing exactly which logic paths have zero tests
2. One-click "Generate Tests" per file or module: sends the function code plus its surrounding context to Claude API and returns a ready-to-run test file (Jest/Vitest for JS) that the developer can copy straight into the repo
3. Drift detector: a lightweight CI webhook that re-runs the coverage heatmap on every push and posts a Slack/email summary flagging newly untested code introduced since the last session

**WHY_NOW:** By May 2026, 41% of all code globally is AI-generated, yet automated testing adoption has not kept pace. The automated code-review market grew from $550M to $4B in 2025 alone. VibeGuard targets systematic, repo-wide test coverage.
**MARKET_SIGNAL:** ~8,000+ startups that built production apps with AI now need partial rebuilds costing $50K-$500K each — a direct consequence of shipping without tests.

---

## Backend Plan (Final, post-validation)

### Data Model

```sql
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  github_id INTEGER UNIQUE NOT NULL,
  github_login TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS repos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  owner TEXT NOT NULL,
  name TEXT NOT NULL,
  full_name TEXT NOT NULL,
  default_branch TEXT NOT NULL DEFAULT 'main',
  webhook_secret TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(user_id, full_name)
);

CREATE TABLE IF NOT EXISTS analyses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  repo_id INTEGER NOT NULL REFERENCES repos(id),
  triggered_by TEXT NOT NULL CHECK(triggered_by IN ('manual','webhook')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','running','done','error')),
  total_files INTEGER,
  tested_files INTEGER,
  coverage_pct REAL,
  heatmap_json TEXT,
  error_msg TEXT,
  started_at TEXT DEFAULT (datetime('now')),
  finished_at TEXT
);

CREATE TABLE IF NOT EXISTS alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  repo_id INTEGER NOT NULL REFERENCES repos(id),
  analysis_id INTEGER NOT NULL REFERENCES analyses(id),
  channel TEXT NOT NULL CHECK(channel IN ('slack','email')),
  destination TEXT NOT NULL,
  message TEXT NOT NULL,
  sent_at TEXT DEFAULT (datetime('now'))
);
```

### API Endpoints

- GET /api/me — return user row (creates on first call)
- GET/POST /api/repos — list and create repos
- GET/DELETE /api/repos/:id — get or remove repo
- GET /api/repos/by-slug?owner=X&repo=Y — slug lookup
- GET/POST /api/repos/:id/analyses — list or trigger analysis
- GET /api/repos/:id/analyses/:aid — get analysis with heatmap_json
- POST /api/repos/:id/analyses/:aid/generate — generate tests for a file via Claude
- POST /api/webhooks/github/:repoId — CI push webhook (HMAC-SHA256 verified)
- GET/POST/DELETE /api/repos/:id/alerts — alert destination management

### Auth
GitHub OAuth via next-auth@5. Express receives Bearer JWT in Authorization header, verifies with jose using NEXTAUTH_SECRET. No express-session.

### Deployment
Railway, two services. SQLite at /data/vibeguard.db (persistent volume).

### Key Libraries
express, better-sqlite3, jose, @babel/parser, @babel/traverse, @octokit/rest, @anthropic-ai/sdk, axios, nodemailer, cors, dotenv

---

## Frontend Plan (Final, post-validation)

### Pages
- `/` — Landing (public)
- `/dashboard` — Protected: list repos, connect new, trigger scans
- `/repo/[owner]/[repo]` — Protected: coverage heatmap grid
- `/repo/[owner]/[repo]/file/[...path]` — Protected: file detail, generate tests
- `/settings` — Protected: Slack/email config, webhook URL

### Auth
next-auth@5 with GitHub provider. JWT stored in cookie. `accessToken` from GitHub OAuth forwarded as Bearer to Express backend.

### State Management
SWR for server data (all calls include Bearer token). useState for UI state. No Redux.

### Styling
Tailwind CSS dark theme (gray-950 base). Heat palette: red (0-39%), orange (40-59%), yellow (60-79%), green (80-89%), emerald (90-100%).

### Key Libraries
next, next-auth@5, swr, clsx, tailwind-merge, react-syntax-highlighter, lucide-react

### Key UX Flows
1. Dashboard → Add Repo → Scan → View Heatmap
2. Heatmap → Click File → Generate Tests → Copy to Clipboard
3. Settings → Copy Webhook URL → Configure on GitHub → Receive Slack Drift Alerts

---

## Validator Corrections Applied

1. **Auth architecture**: Removed dual-OAuth conflict. next-auth@5 is sole auth provider; Express validates JWTs via `jose`.
2. **LLM integration**: Removed `openai` from frontend. Single Claude/Anthropic integration in Express backend only.
3. **Token exposure**: Removed `@octokit/rest` from browser. All GitHub API calls go through Express backend; tokens never sent to browser.
4. **Crypto module**: `tokenCrypto.js` (not `crypto.js`) to avoid Node built-in shadowing.
5. **Sync analysis**: No job queue for MVP; synchronous with 200-file cap and 60s timeout.
6. **JS/TS only**: Static analysis explicitly scoped to JS/TS via @babel/parser; no Python.
7. **by-slug endpoint**: Added `GET /api/repos/by-slug` registered before `:id` route.
8. **Webhook HMAC**: Explicit implementation with `timingSafeEqual` and `express.raw()`.
