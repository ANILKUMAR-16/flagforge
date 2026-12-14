# FlagForge: pitch kit

Everything you need for the 5-minute video and the submission form.
Replace every `[BRACKETED]` item before recording.

---

## 1. Pitch script (≈ 4:45)

### ① Who I am (0:00–0:45)
> Hi, I'm Anil Kumar Kommana, founder of FlagForge. I'm a B.Tech Computer Science student specialising in Cyber Security at SRM University-AP, graduating in 2027. I like building practical software: full-stack apps, AI systems and cloud tools. Security is my specialisation, and capture-the-flag events are how most of us learn it. Running one is still far too hard, and that's why I built FlagForge.

*(Show github.com/ANILKUMAR-16 on screen.)*

### ② My best work (0:45–1:15)
> My best project before this is Lenny Growth Assistant: a full-stack AI assistant built with FastAPI, React, PostgreSQL and a RAG pipeline. You ask questions about podcast content and it answers with citations to the exact source. [ADD ONE NUMBER AS PROOF, e.g. "it indexes N episodes", "answers in under X seconds", "used by N people", or GitHub stars.]

*(Show the Lenny Growth Assistant UI answering one question, with a citation, for 5 seconds.)*

### ③ Why FlagForge wins (1:15–2:15)
> **Who it's for:** college security clubs, bootcamps, and companies running security-awareness days, and later, hiring teams screening security engineers.
>
> **The problem:** running a CTF is painful. Someone has to spend days writing challenges, then set up a platform like CTFd on a server, and on the day itself babysit the scoreboard. So most clubs run one event a year, or none.
>
> **Why not just Claude?** Claude can invent a great puzzle in ten seconds. But Claude can't give sixty students a shared link, check their answers without revealing the flag, keep a live scoreboard, stop the clock at 6 pm, or tell you afterwards which challenge nobody solved. FlagForge does all of that.
>
> **And there's no AI inside FlagForge.** The organizer's own Claude plan does the creative work over MCP. We only store, check and serve. That means our cost per event is close to zero, so we can price for a student club.

### ④ Demo (2:15–4:15)
Follow the run-sheet in section 2 exactly.

### ⑤ The money (4:15–4:55)
> **Cost:** FlagForge pays no AI bills, only hosting: Vercel plus Neon Postgres. A 60-player, 2-hour event costs us roughly [₹5–10] in hosting at the start, falling with scale.
>
> **Pricing:** free for one small event (up to 25 players), so every club can try it. ₹499 per event for clubs and fests, up to 300 players. $49 a month for companies and hiring teams.
>
> **First 100 customers:** India has [hundreds] of engineering colleges with security or coding clubs. I'll start with SRM AP's own security club, then go to college fests (every tech fest runs a CTF), post free "CTF in a box" events in college Discords and on LinkedIn, and partner with bootcamps. Every event shows "Powered by FlagForge" on the projector to sixty students, and that's our growth loop.
>
> **After 1 year:** 300+ college clubs and 10 paying companies. **After 3 years:** the default way security teams run training and hiring CTFs, with a challenge marketplace where organizers share and sell their best events.
>
> Thank you. The live link and the MCP connector are in my submission. Go play the warm-up CTF.

---

## 2. Demo run-sheet (2 minutes)

**Before recording:**
- Log in to FlagForge (demo account), keep the **dashboard** open in tab 1
- Claude (claude.ai) in tab 2, with the FlagForge connector added and **enabled** in a fresh chat
- An incognito window ready as "a student" (tab 3)
- Do one full dry run first, because the first Claude call takes a few seconds

| Time | Do | Say |
|---|---|---|
| 0:00 | Tab 2 (Claude). Paste **Prompt A** | "I'm a club organizer. I just ask Claude." |
| 0:15 | Claude calls `create_event`, approve if asked | "Claude designs the challenges and sends them into FlagForge over MCP." |
| 0:35 | Click the organizer link → event page with the **✦ made with Claude** badges | "Here it is in my app. Six challenges, flags hashed. I can't even read them." |
| 0:50 | Click **Edit** on one challenge, change points 100 → 150 and tweak the hint, **Save** | "I stay in control. I edit anything." |
| 1:05 | Click **▶ Go live**, copy the player link | "One click, and it's live." |
| 1:10 | Tab 3 (incognito): open the player link, join as `team_volopay` | "A student joins with a team name, no account." |
| 1:20 | Open the easiest challenge, submit a wrong flag, then the right one → **🩸 FIRST BLOOD** | "Flags are checked by plain code, with no AI involved." |
| 1:40 | Back in tab 1: scoreboard + activity feed updated | "The organizer sees it live." |
| 1:50 | Tab 2: paste **Prompt B** → Claude calls `get_event` and summarises | "After the event, Claude reads the results and tells me what to fix next time." |

**Prompt A:**
```
Create a 6-challenge beginner CTF on FlagForge called "Volopay Demo Night", 60 minutes long,
for first-year engineering students. Mix crypto (caesar, base64, xor), one log-forensics challenge
and one small JavaScript reverse-engineering challenge. Make sure every flag is in flag{...} format
and is solvable from the data alone. Include hints.
```

**Prompt B:**
```
How is "Volopay Demo Night" going? Which challenges are too hard or too easy, and what should I change?
```

**Easy flag for the live solve:** Claude chooses the flags, so ask in the same chat right after Prompt A: *"what's the flag for the first challenge?"*. Do this off camera, before going live.

---

## 3. Submission form answers

**Founder:** Anil Kumar Kommana · https://github.com/ANILKUMAR-16

**Live app:** `https://YOUR-APP.vercel.app`
**Test login:** `demo@flagforge.dev` / `demo1234` (pre-filled on the login page)
**Try as a player:** `https://YOUR-APP.vercel.app/play/warmup` (a live 5-challenge CTF)

**MCP link and steps:**
```
1. Log in at https://YOUR-APP.vercel.app/login (demo@flagforge.dev / demo1234)
2. Copy the connector URL from the "Connect Claude" card on the dashboard
3. Claude → Settings → Connectors → Add custom connector → name "FlagForge", paste URL → Add
4. In a new chat enable FlagForge (tools menu) and ask:
   "Create a 5-challenge beginner CTF on FlagForge called 'Test Night', 60 minutes."
5. Open the organizer link Claude returns. Edit a challenge, click Go live, open the player link.
```
Or, so you don't need to log in at all, paste the URL directly: `https://YOUR-APP.vercel.app/api/mcp/<DEMO_MCP_KEY>` (set `DEMO_MCP_KEY` in Vercel before the first deploy, see README).

**No AI inside:** the repo contains no AI SDKs or keys. Dependencies: `next`, `react`, `postgres`, `bcryptjs`.
