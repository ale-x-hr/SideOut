# SideOut

Team registration platform for events and tournaments. Organizations create rooms (events), members join rooms and form teams. Admins control room status and can see everyone, regular members only see what they're part of.

Built with Express + Supabase on the backend, React + Vite on the frontend.

---

## Setup

You need a Supabase project. Create a `.env` file inside `apps/api/`:

Install deps from the root:

```bash
npm install
```

---
 
## Running it

```bash
npm run dev
```

That starts both the API (port 5000) and the UI (port 3000) at the same time via `concurrently`. Open `localhost:3000`.

---

## How it works

**Auth** — Supabase handles the actual auth (email magic links, JWT). The API validates tokens on every request and uses them to figure out who's asking. Sessions are stored in localStorage with a 1hr expiry and auto-refreshed 60 seconds before they expire.

**Orgs + rooms** — Users create organizations, which have rooms inside them. When you visit an org's rooms page the API auto-joins you as a member if the org isn't invite-only. Admins see all rooms; regular members only see rooms they've joined.

**Teams** — Teams live inside open rooms. Anyone in the room can create or join a team (unless it's invite-only). The team creator is automatically the first member.

**Room codes** — Random 6-char codes in `AAA000` format (3 letters + 3 digits). Generated on creation, no collision retry logic yet.

**Socket.IO** — Used for real-time room updates. Right now it just broadcasts a `room-updated` event when someone joins a room. The UI receives it but doesn't do much with it yet — see below.

---

## COMPLETED

- Full auth flow: signup (email + magic link), login by email or username, password reset
- Org creation + member management (promote/demote admin, kick members)
- Room creation (admin only), join/leave, status changes (draft → open → closed → archived)
- Team creation, join/leave, member list
- Admin vs member views are split correctly
- Real-time socket connection per room

---

## TODO

**Core logic for tournament finalization and bracket creation** - create the pools, brackets, and schedules automatically given a set of requirements.

**Socket.io is half-done** — the server broadcasts `room-updated` when someone enters a room, but the UI doesn't actually re-fetch or update anything when it receives the event. So if someone joins your room or a team changes, you won't see it without refreshing. Need to hook up the event listener to trigger a teams refetch.

**Room code collisions** — `generate_room_code` picks randomly from 26^3 * 10^3 = ~17M combinations, so collisions are unlikely but possible. There's no retry if the insert fails on a duplicate code. Should add a loop.

**Invite-only orgs** — the `invite_only` column exists in the DB and the API enforces it, but there's no UI to create an org as invite-only. Right now everything is open-join by default.

---
