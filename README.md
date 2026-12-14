# ⚑ FlagForge

**Your Claude designs the CTF. FlagForge runs the battle.**

FlagForge hosts live Capture-The-Flag security events. An organizer asks Claude for a CTF, and Claude designs the challenges and sends them to FlagForge over MCP. The organizer reviews and edits them, shares one link, and FlagForge runs the event: team join, hashed flag checking, paid hints, first-blood tracking, a countdown and a live projector scoreboard.

**There is no AI inside FlagForge.** No OpenAI, Anthropic or other AI keys exist anywhere in this code. All thinking is done by the customer's own Claude plan.

---

## Deploy (about 10 minutes, free tiers)

### 1. Push to GitHub
```bash
cd flagforge
git init && git add . && git commit -m "FlagForge v1"
gh repo create flagforge --public --source=. --push     # or create the repo on github.com and push
```

### 2. Import into Vercel
1. Go to https://vercel.com/new, import the `flagforge` repo and keep the defaults (Next.js is detected).
2. **Before** clicking Deploy, open **Environment Variables** and add:
   | Name | Value |
   |---|---|
   | `SESSION_SECRET` | any long random string (e.g. output of `openssl rand -hex 32`) |
3. Click **Deploy**. The first deploy will fail at runtime until the database exists, which is expected.

### 3. Add a Postgres database (Neon, free)
1. In your Vercel project go to **Storage → Create Database → Neon (Serverless Postgres)** and connect it to the project.
   This sets `DATABASE_URL` automatically.
   *(Or create a project at https://neon.tech, copy the **pooled** connection string and add it yourself as `DATABASE_URL`.)*
2. **Deployments → ⋯ → Redeploy.**

On the first request, FlagForge creates its tables and seeds a demo account and a live demo event. No migration step is needed.

### 4. Check it
- `https://YOUR-APP.vercel.app` shows the landing page.
- `https://YOUR-APP.vercel.app/play/warmup` shows the live demo CTF (5 challenges).
- `https://YOUR-APP.vercel.app/login` logs you in. The demo account is pre-filled: **demo@flagforge.dev / demo1234**

Optional env vars: `DEMO_EMAIL`, `DEMO_PASSWORD`, `APP_URL` (force the public URL used in links), and `DEMO_MCP_KEY`, a fixed connector key for the demo account so judges can paste the MCP URL without logging in. Generate it with `echo ffk_$(openssl rand -hex 18)`. Set these **before the first request**, because the demo account is seeded only once.

---

## Connect FlagForge to Claude

1. Log in to FlagForge and copy your **connector URL** from the dashboard. It looks like
   `https://YOUR-APP.vercel.app/api/mcp/ffk_xxxxxxxx…`
2. In Claude (claude.ai or the desktop app) go to **Settings → Connectors → Add custom connector**.
3. Name: `FlagForge`. URL: paste it. Click **Add**.
4. In a new chat, make sure FlagForge is enabled in the tools (🔧) menu, then ask:

> Create a 6-challenge beginner CTF called "Club Night" for my college security club, 90 minutes long. Mix crypto, log forensics and one small reverse-engineering challenge.

Claude calls `create_event` and replies with the organizer and player links.

### MCP tools
| Tool | What it does |
|---|---|
| `create_event` | New event (draft) with a full set of challenges |
| `add_challenges` | Add challenges to an event |
| `update_challenge` | Edit any field, or replace the flag |
| `delete_challenge` | Remove a challenge |
| `update_event` | Edit title/description/duration, or go `live` / `ended` / `draft` |
| `get_event` | Challenges, per-challenge stats (solves, wrong attempts, hints, first blood), scoreboard, activity |
| `list_events` | All your events |

Transport: MCP Streamable HTTP (stateless JSON-RPC over POST). Auth is a per-organizer secret key in the URL, which can be rotated from the dashboard.

---

## Run locally
```bash
npm install
echo 'DATABASE_URL=postgres://postgres@localhost:5432/flagforge' > .env.local
echo 'SESSION_SECRET=dev' >> .env.local
npm run dev
```

## How it's built
- **Next.js 15 (App Router)**: UI and API in one app
- **Postgres** via `postgres` (works with Neon, Supabase or any Postgres)
- `lib/core.js`: all business logic, shared by the web UI and MCP so both behave the same
- `lib/mcp.js`: the MCP server, written by hand with no SDK
- Flags are stored as `sha256(per-event-salt : flag)`, so organizers, players and the database never see plaintext flags
- Wrong-flag rate limit (3s per team per challenge), hint costs capped at challenge points, organizer data isolated by account

## Author
Built by **Anil Kumar Kommana**: [github.com/ANILKUMAR-16](https://github.com/ANILKUMAR-16)

## Security notes
- Player pages never receive flag hashes or locked hints.
- Each MCP key only reaches its own organizer's events, and can be rotated from the dashboard.
- Challenge text is rendered as plain text (no HTML), so Claude-written content can't inject scripts.
