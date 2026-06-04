# KinDocket

**Your family at your side through every court.**

A private web app for families navigating US divorce (especially immigrants ages 25–45): review motions together, track every court level, share only what lawyers need, and never miss a deadline.

## What it does today (MVP)

- **Deadlines** — filing, signature, hearing, and expected-response dates with a dashboard reminder window (e.g. “2 days left”)
- **Cases & court tracks** — one matter with trial, superior, appellate, and supreme court sections
- **Documents** — upload versions, track mistakes and corrections, note where you stopped on a motion
- **Team** — admin, family, and lawyer roles; grant access per document or whole case (lawyers don’t see everything)
- **Reminders API** — endpoint for a daily scheduled job (email SMTP can be wired next)

## Quick start

```bash
cd court-case-hub
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in:

- **Email:** `admin@local.dev`
- **Password:** `changeme`

(Override with `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env.local`.)

## Suggested workflow

1. Create a **case** (your state/jurisdiction).
2. Add **court tracks** (trial, superior, appeal, supreme).
3. Add **deadlines** on the Deadlines page — set “remind me X days before.”
4. Add **documents** per court track; upload new versions as you revise motions.
5. Invite **family** or **lawyers** on Team — grant only the documents they need.

## Daily reminders (Windows Task Scheduler)

Call once per day:

```
http://localhost:3000/api/reminders?key=YOUR_CRON_SECRET
```

Set `CRON_SECRET` in `.env.local`. Logs appear in the server console until SMTP is configured.

## Roadmap (your vision)

- Court docket APIs (trial + appeal) auto-pull filings
- Real email notifications via SMTP
- Finer-grained custom permissions per person
- Encrypted storage and hosting hardening for sensitive legal files

## Data location

SQLite database and uploaded files live in `./data/` (not committed to git).
