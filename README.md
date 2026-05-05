# VibeGuard

> Instant test coverage auditor and auto-fixer for AI-generated codebases

**Auto-generated MVP scaffold** — created 2026-05-05 by autoprod pipeline.

---

## What is VibeGuard?

VibeGuard helps solo developers and small teams who shipped a vibe-coded web app (using Cursor, Claude Code, or Lovable) and are now hitting mysterious production bugs they cannot diagnose.

**Core Problem:** AI coding agents optimise for generating features, not verifying them. Most vibe-coded apps ship with near-zero test coverage. Developers have no fast way to audit what is untested or get runnable tests generated in the same natural-language style they used to build the app.

**Target User:** Solo devs and small teams with AI-generated codebases hitting production bugs.

---

## MVP Features

1. **Coverage Heatmap** — Connect a GitHub repo; VibeGuard statically analyses every JS/TS file, maps functions and routes, and renders a visual heatmap showing which logic paths have zero tests.

2. **One-Click Test Generation** — Click "Generate Tests" on any file; Claude AI returns a ready-to-run Vitest/Jest test file you can copy straight into the repo.

3. **Drift Detector** — A CI webhook that re-runs the coverage heatmap on every push and posts a Slack/email summary flagging newly untested code introduced since the last session.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15 + Tailwind CSS |
| Backend | Node.js + Express |
| Database | SQLite (better-sqlite3, WAL mode) |
| Auth | next-auth v5 (GitHub OAuth) |
| AI | Anthropic Claude API (test generation) |
| Deploy | Railway (two services) |
| Analysis | @babel/parser (JS/TS AST) |

---

## Architecture

```
Browser (Next.js)  ──Bearer JWT──►  Express API  ──►  SQLite DB
        │                                │
        └─── next-auth (GitHub OAuth) ◄──┘
                                         │
                                    @babel/parser (AST)
                                    Claude API (tests)
                                    GitHub API (repo files)
```

---

## How to Run

### Prerequisites
- Node.js 20+
- GitHub OAuth App (create at https://github.com/settings/developers)
- Anthropic API key

### Backend (Express API)

```bash
cd server
npm install

# Copy and fill in env vars
cp .env.example .env

npm start
# Runs on http://localhost:3001
```

### Frontend (Next.js)

```bash
cd frontend
npm install

# Copy and fill in env vars
cp .env.example .env.local

npm run dev
# Runs on http://localhost:3000
```

### Environment Variables

**Backend (`server/.env`):**
```
NEXTAUTH_SECRET=your-32-char-secret
GITHUB_CLIENT_ID=your-github-oauth-client-id
GITHUB_CLIENT_SECRET=your-github-oauth-client-secret
GITHUB_TOKEN=your-github-pat-for-repo-access
ANTHROPIC_API_KEY=your-anthropic-api-key
DATABASE_PATH=./vibeguard.db
PORT=3001
FRONTEND_URL=http://localhost:3000
```

**Frontend (`frontend/.env.local`):**
```
AUTH_GITHUB_ID=your-github-oauth-client-id
AUTH_GITHUB_SECRET=your-github-oauth-client-secret
AUTH_SECRET=your-32-char-secret   # same as NEXTAUTH_SECRET above
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
```

---

## Why Now?

By May 2026, 41% of all code globally is AI-generated, yet automated testing adoption has not kept pace. The phrase "vibe coding bubble, everyone builds, nobody tests" is circulating widely across dev communities. The automated code-review market grew from $550M to $4B in 2025 alone. VibeGuard targets the next logical step: systematic, repo-wide test coverage.

---

## Repository Structure

```
autoprod-2026-05-05/
├── server/          # Express REST API
├── frontend/        # Next.js 15 app
├── README.md
├── PRODUCT.md       # Full idea + plans detail
└── .autoprod        # Marker file (date: 2026-05-05)
```
