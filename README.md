# EventHub — Unstop-style event platform

A full-stack event discovery platform (like Unstop) with:
- Event listings, search, and category filters
- User signup/login (JWT auth)
- Bookmarking events
- **Automatic deadline reminder emails** for bookmarked events (1 week / 1 day / 3 hours before deadline)
- **"Recommended for you"** section based on user interests (content-based recommendation, like YouTube suggestions)

Stack: **MongoDB, Express, React (Vite), Node.js** — the MERN stack.

---

## 1. Prerequisites

- [Node.js](https://nodejs.org) (v18 or later)
- A MongoDB database — either:
  - Install MongoDB locally, **or**
  - Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) (recommended, no local install)
- (Optional, for reminder emails) A Gmail account with an **App Password** (Google Account → Security → 2-Step Verification → App Passwords). You can skip this at first — the site works fine without it, you just won't get reminder emails.

---

## 2. Open the project in VS Code

Unzip this project, then in VS Code: `File → Open Folder` → select `event-platform`.

You'll run the backend and frontend in **two separate terminals, at the same time**.

---

## 3. Backend setup (Terminal 1)

```bash
cd backend
npm install
cp .env.example .env
```

Open `.env` and set:
- `MONGO_URI` — your MongoDB connection string
- `JWT_SECRET` — any long random string
- `EMAIL_USER` / `EMAIL_PASS` — optional, only needed for reminder emails

**Seed sample events:**
```bash
npm run seed
```
You should see: `✅ Inserted 5 sample events!`

**Start the backend:**
```bash
npm run dev
```
You must see both of these lines before continuing:
```
✅ MongoDB connected
✅ Server running on http://localhost:5000
```
**If you don't see both lines, stop here and fix that first** — nothing else will work until the backend is actually running. See Troubleshooting below.

---

## 4. Frontend setup (Terminal 2 — open a new terminal, keep the backend running)

```bash
cd frontend
npm install
npm run dev
```

Open the URL it prints, usually `http://localhost:5173`.

---

## 5. Try it out

1. Go to `/signup`, create an account, pick a few interests (e.g. "web dev", "AI/ML")
2. Home page shows a **"Recommended for you"** section matching your interests
3. Click **Bookmark** on any event
4. The backend checks bookmarked events every hour and emails a reminder as the deadline approaches (only if you configured `EMAIL_USER`/`EMAIL_PASS`)

To test reminders quickly instead of waiting an hour: in `backend/services/reminderScheduler.js`, change `cron.schedule('0 * * * *', ...)` to `cron.schedule('*/1 * * * *', ...)` (runs every minute), and seed/add an event with a deadline a couple hours from now.

---

## 6. Troubleshooting

### "No events" shown / blank page

This almost always means the frontend can't reach the backend. Work through these in order:

**Step 1 — Is the backend actually running?**
Check Terminal 1. You need to see `✅ MongoDB connected` and `✅ Server running on http://localhost:5000`. If the process crashed or shows an error, the frontend has nothing to talk to. Common causes:
- `MONGO_URI` in `.env` is wrong, still the placeholder, or your Atlas IP whitelist doesn't include your current IP
- Local MongoDB isn't installed/running (if not using Atlas)

**Step 2 — Test the backend directly in your browser**
Visit `http://localhost:5000/` — you should see the text `Event platform API is running`.
- If the page won't load at all → the backend isn't running. Fix Step 1 first.
- If it loads fine → backend is up, move to Step 3.

**Step 3 — Did you seed the database?**
```bash
cd backend
npm run seed
```
An empty database will correctly show "No events" — that's not a bug, just means there's no data yet.

**Step 4 — Check the browser console (F12 → Console/Network tab)**
- A `CORS` or `Network Error` with a `null` status code almost always means the backend isn't reachable at all (see Step 1/2), not a real CORS policy issue.
- A real `404` means the API route is wrong — check you're on the latest code from this zip.
- A `500` means the backend hit an error — check Terminal 1 for the stack trace and share it.

### Port already in use
If `npm run dev` (backend) fails with `EADDRINUSE`, something else is already using port 5000. Either stop that process or change `PORT` in `.env` (and update `frontend/src/api/axios.js` baseURL to match).

### Still stuck
Copy the exact error text from Terminal 1 (backend) and the browser Console tab, and share both — that pinpoints the issue immediately.

---

## 7. Project structure

```
event-platform/
├── backend/
│   ├── config/db.js
│   ├── models/            # User, Event, Bookmark
│   ├── routes/            # auth, events, bookmarks
│   ├── middleware/auth.js
│   ├── services/reminderScheduler.js
│   ├── seed.js
│   └── server.js
└── frontend/
    └── src/
        ├── api/axios.js
        ├── context/AuthContext.jsx
        ├── components/
        ├── pages/
        └── App.jsx
```

## 8. How the two "extra" features work

**Automatic deadline reminders** — each bookmark stores `oneWeekSent`/`oneDaySent`/`threeHoursSent` flags. An hourly cron job checks all bookmarks' time-to-deadline and emails once per threshold.

**Interest-based recommendations** — users pick interest tags; events have tags too. `/api/events/recommended` finds events whose tags overlap the user's interests, sorted by soonest deadline, falling back to soonest-deadline events generally if there's no match — similar in spirit to how YouTube surfaces content matching your interests.

## 9. Ideas to extend

- Admin panel to post new events (`POST /api/events` route already exists)
- Push notifications instead of/alongside email (Firebase Cloud Messaging)
- Collaborative filtering recommendations once you have more usage data
- Deploy: backend → Render/Railway, frontend → Vercel/Netlify, DB → MongoDB Atlas


## 10. Automatic Devfolio and Unstop event importer

EventHub can now collect public events from Devfolio and Unstop once per day. The backend runs the importer in the background, normalizes event details, stores prize information, updates existing records, and avoids duplicates using the source and source-event identifier. New valid events become visible through the normal event list immediately after synchronization.

Copy `backend/.env.example` to `backend/.env` and configure the database and JWT values. The importer settings are:

```env
AUTO_SYNC_ENABLED=true
EVENT_SYNC_CRON=0 2 * * *
SYNC_ON_STARTUP=false
DEVFOLIO_EVENTS_URL=https://devfolio.co/hackathons
UNSTOP_EVENTS_URL=https://unstop.com/hackathons
```

`EVENT_SYNC_CRON=0 2 * * *` runs the job daily at 2:00 AM according to the server timezone. Set `SYNC_ON_STARTUP=true` if the first synchronization should run when the backend starts. The importer respects public access boundaries and does not bypass login pages, CAPTCHAs, or anti-bot protections. If a source changes its page structure or requires an approved API, its adapter may need to be updated.

The frontend now supports searching event descriptions and tags, filtering by source and minimum prize, sorting by highest prize, viewing the source and last synchronization time, and opening the original registration link. The synchronization status is available at `GET /api/events/sync/status`; an authenticated manual sync can be started with `POST /api/events/sync`.

The importer stores the following additional event fields: `source`, `sourceEventId`, `sourceUrl`, `lastSyncedAt`, `contentHash`, `status`, and a structured `prize` object containing `amount`, `currency`, and `description`.
