# TriageFlow — writeup

**Live:** https://triageflow.app.space · **Repo:** https://github.com/tszywzx/triageflow · **Demo data:** fictional only

![The board](./docs/screenshots/board.png)

## The brief

A habit tracker is a single-player CRUD form. The interesting version of "build something with DeepSpace" is a surface that is only useful when several people are looking at the same changing state. TriageFlow is that surface: an emergency department board where the waiting room, the treatment bays and the next clinician are one live object.

The product question I kept asking while building: *what does a clinician need to know in the two seconds before walking into a bay?* The board answers with four things:

1. how sick the patient is (acuity),
2. how long they have been waiting (a clock that never stops),
3. who owns the next move (role and assignment), and
4. what the previous clinician noticed (the handoff brief).

## Why this shape

The domain gives the app a natural collaboration boundary. A nurse can register a patient and record vitals; a physician owns the disposition. That is not a UI preference — it is a safety rule. If the rule lives only in a disabled button, it is decoration. So I made every patient write a server action that re-checks the caller's role against the room's roster before touching a record.

The realtime requirement is equally natural. Two screens are not a demo trick here; they are the product. A move that only updates the person who made it is worse than a whiteboard.

## What is in the app

| Surface | What it does |
| --- | --- |
| **Board** (`/home`) | Four lanes, wait clocks, acuity, assignment, per-patient AI brief. Drag a card (physician) or open the drawer for explicit moves. |
| **Patient drawer** | Presentation, vitals, disposition stepper, room/physician assignment, AI handoff brief, timeline, edit/remove. |
| **Activity** (`/activity`) | Append-only audit trail, grouped by day, filterable by moves/intake/AI/removed. |
| **Care team** (`/team`) | Live roster, online status, per-user role management, invite link, permission model. |
| **Access** (`/home` signed out) | A gated clinical entry screen with an illustrative board preview; no records socket is opened. |

### Screens

**Patient drawer** — the working surface for a single chart.

![Patient drawer](./docs/screenshots/patient-drawer.png)

**Care team** — the role model, made operable.

![Care team](./docs/screenshots/team.png)

**Signed-out entry** — branded, gated, and explicit about the demo boundary.

![Access screen](./docs/screenshots/access.png)

## The integrations

TriageFlow uses four DeepSpace surfaces; the first three are required by the brief and the fourth is the bonus.

### 1. Auth — identity and a real role boundary

`DeepSpaceAuthProvider` + `AuthGate` wrap the whole app. The app is fully gated: `/home`, `/activity` and `/team` all require a session. A signed-out visitor gets `AccessScreen`, not a half-mounted Records socket.

The room role is the clinical role:

| Room role | Clinical role | Can register | Can move/discharge | Can manage team |
| --- | --- | --- | --- | --- |
| `admin` | Physician | yes | yes | yes |
| `member` | Nurse | yes | no | no |
| `viewer` | Observer | no | no | no |

New sign-ins default to `member` (nurse). A physician promotes a colleague from **Care team**; the records socket reconnects with the new role. The app owner is pinned to `admin` by the platform.

### 2. Records — the live patient store

Two collections, both registered in `src/schemas.ts` and enforced by the Durable Object:

- **`patients`** — demographics, chief complaint, acuity, status, room, assignment, vitals (JSON), AI brief, arrival/first-seen/discharge timestamps.
- **`activity`** — append-only audit rows: actor, action, summary, from/to status, timestamp.

Every screen subscribes with `useQuery`. A move writes once and broadcasts to all clients; the Durable Object applies the read policy before anything crosses the wire.

Crucially, **clients cannot write either collection**. `patients` has `create/update/delete: false` for `member` and `viewer`, and `activity` has `create: false` for everyone. The worker's server actions are the only write path. That is deliberate: it lets one action validate the transition, write the patient and append the audit row in one round-trip, without trusting a client-generated status.

### 3. Presence — who is here, and who is looking at what

Two layers:

- `usePresence()` reads `lastSeenAt` heartbeats from the users collection. The **On shift** rail shows online/away and the roster role. The **Bays occupied** meter is derived from the live board.
- `usePresenceRoom('triage:board')` broadcasts the selected patient per tab. When a physician opens Maya's drawer, other screens show a live **eye + count** on Maya's card and *"Dr. Lena Ortiz viewing"* in the drawer. The identity comes from the verified JWT, so it cannot be spoofed.

The presence room is ephemeral by design: closing the tab removes the viewer within a second. The heartbeat list is persistent and coarser (about a minute), which is the right trade-off for "who is on shift".

### 4. Worker — server actions and an AI handoff brief

`src/actions/index.ts` defines six actions:

| Action | Who | What it does |
| --- | --- | --- |
| `createPatient` | nurse, physician | Registers a waiting patient + audit row |
| `updatePatientIntake` | registrar or physician | Edits demographics, vitals, working note + audit row |
| `updatePatient` | physician | Status move, room, assignment, discharge + audit row |
| `summarizePatient` | nurse, physician | Calls Claude and stores the brief + audit row |
| `seedDemoBoard` | nurse, physician | Seeds a fictional, empty board |
| `deletePatient` | physician | Removes the chart, keeps the deletion audit row |

Each handler resolves the caller's role with `resolveAppRole(env, userId)` **inside the worker** and refuses before touching a record. The actions use `tools.*`, which bypass per-record RBAC by design — the role check is the authorization boundary, and the audit row is written with the same identity.

The AI path uses `createDeepSpaceAI(env, 'anthropic')` and `generateText` with `claude-haiku-4-5`. I switched from `claude-haiku-5-5` after observing that its default reasoning budget consumed the entire output allowance and returned an empty brief; 4.5 is fast, non-reasoning and good enough for a three-line summary. The prompt is deliberately constrained:

> Presentation: one sentence. Watch for: 1–2 red flags or missing data. Next: 1–2 immediate steps. Never invent values, never state a definitive diagnosis, under 90 words.

The brief is stored on the patient, attributed to the requesting clinician, and broadcast like any other record. There is a 15-second per-patient cooldown to prevent accidental double-spend. The model call is owner-billed (`authToken` omitted), so a signed-in nurse does not need DeepSpace credits to request a brief.

## Security model

- **Server-authorized writes.** No patient or activity row can be created or edited from a browser session; the DO denies it. The action re-checks the role and audits the write.
- **Gated sockets.** The scaffold's `wsRoute` accepts tokenless connections so public apps work. TriageFlow is fully gated, so I changed it to return `401` before upgrading any records, presence, cron or jobs websocket without a verified JWT. Hiding the UI was not enough.
- **Permissions before broadcast.** The DO read policy drops records the caller may not see before sending them; the client is not the security boundary.
- **Role changes are platform-enforced.** `useUsers().setRole` is rejected unless the caller is already an admin, and the owner is pinned.
- **Known limits.** This is a demo, not a clinical system: no HIPAA controls, no field-level redaction, no break-glass access, no audit export, no rate limit beyond the AI cooldown, and free-text fields can contain anything. Do not enter real PHI.

## Design decisions

The app is a wall board, not a marketing page. I used a dense, dark "night shift" palette with a single signal-lime accent, IBM Plex Sans for the chart and IBM Plex Mono for vitals, clocks and lane codes. The four lanes are always visible; the activity rail appears only at very wide widths so the board stays the primary surface.

A few interaction choices matter more than the styling:

- **The board is home.** No dashboard detour; the first signed-in screen is the work.
- **Drag is a shortcut, not the only path.** Every move is also an explicit button in the drawer; HTML5 drag is not reliable on touch, so the drawer is the complete interface.
- **Wait clocks never stop.** The UI re-renders on a 15-second tick, and overdue cards get a red flag only after the acuity target plus a 10-minute grace period.
- **Empty states are real states.** The first-run board offers *Register a patient* and *Load demo board* with a clear "fictional data" label.
- **Every async write is visible.** Buttons use the `loading` state; failures are toasts; the action's error string is safe to show.

## Testing

```sh
npm run validate   # tsc + vitest
npm run lint       # rules-of-hooks
npm run build
```

The committed unit tests cover the pure queue logic: duration formatting, acuity/arrival ordering, overdue targets, lane clocks and next-up selection.

I also drove the app with two Playwright browser contexts during development:

- a physician move on Priya Nair appeared in the nurse's **Triaged** lane without a reload;
- the nurse's drawer showed **Physician only** and no move button;
- promoting the nurse to **Physician** from **Care team** unlocked the move controls on the next connection;
- registration → edit intake → remove completed as one flow;
- **Generate handoff brief** produced a real Claude response and persisted it on the chart.

The multi-user assertions live in the temporary dev spec I used during the build, not in the committed suite, because they require an app owner/physician role and the local test-account pool. The shipped smoke/collab specs still cover the gated entry, hydration, signed-in shell and API status page.

## Trade-offs and what I would do next

- **Room roles instead of a clinical role table.** Mapping `admin/member/viewer` to physician/nurse/observer keeps the permission story inside DeepSpace's RBAC and avoids a second authorization system. The downside is that a real department would want richer roles (charge nurse, resident, attending) and per-role field visibility. I would add a `clinicians` collection with a role column and a server-side policy table, while keeping the room role as the coarse gate.
- **No bed board.** Rooms are free text. The next version would model bays as records, show occupancy, and suggest the next available monitored bed.
- **No notifications.** The board is pull-based; a real ED needs a page for a critical result or a handoff request. DeepSpace messaging or a Worker job could fan that out.
- **AI is a draft, not a decision.** The brief is labelled *Draft · verify* and the prompt forbids a definitive diagnosis. I would add a structured extraction step (chief complaint → problem list) and a human-confirm gesture before it enters the chart.
- **Scale.** `useQuery` sends the full collection. That is fine for a demo board; a real department needs date-scoped queries and archival of discharged patients.

## Live coding readiness

The natural follow-ups are all small and visible:

- add a **"Re-triage"** action that revises acuity and writes an audit row;
- add **keyboard navigation** between cards (`j`/`k`, Enter to open);
- add a **shift handoff** action that summarizes every active patient into one printable brief;
- add **per-patient comments** as a third collection with collaborator permissions.

The first two are mostly UI; the second two reuse the existing action + activity pattern, which is the point of the architecture.

## Reproduce

```sh
npm install
npx deepspace auth login
npx deepspace dev start
```

Sign in, promote a second account from **Care team**, and open two browsers. The board is the demo.
