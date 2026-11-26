# TriageFlow

**A realtime emergency-department triage board.** Waiting room, treatment bays, role-checked moves and an AI handoff brief — one live board for the whole care team.

[Live app](https://triageflow.app.space) · [Writeup](./WRITEUP.md) · [GitHub repo](https://github.com/tszywzx/triageflow)

![TriageFlow board](./docs/screenshots/board.png)

## What it does

- **Four lanes, one source of truth.** Waiting → Triaged → In room → Discharged. Every move is written once to the Records room and broadcast to every open screen.
- **Role-checked moves.** Nurses register patients and record intake; physicians move the board and set disposition; observers are read-only. The rule is enforced in a worker action, not in a hidden button.
- **Presence.** Who is on shift, and which patient each clinician is reviewing right now.
- **AI handoff brief.** One click sends the chief complaint, vitals and working note through Claude and attaches a three-line brief to the chart.
- **Audit trail.** Every registration, move, assignment and brief is attributed to the clinician who made it.

## Stack

Built on [DeepSpace](https://docs.deep.space): Auth (JWT identity), Records (SQLite in a Durable Object + websocket broadcast), Presence (heartbeats and a live presence room), and a Worker (server actions + Claude via `createDeepSpaceAI`).

## Run locally

```sh
npm install
npx deepspace auth login
npx deepspace dev start
```

Open the printed localhost URL and sign in. The first account to sign in is the app owner (physician). A new sign-in joins as a nurse; promote them from **Care team**.

## Demo flow

The live deployment is already seeded with seven fictional patients and one AI brief. A fresh local app starts empty and offers **Load demo board**.

1. Sign in with the app owner account (physician). With a fresh local app, choose **Load demo board** on the empty board.
2. Open **Maya Rodriguez** → **Generate handoff brief**.
3. Open Priya Nair → **Move to Triaged**. Watch a second browser update without a refresh.
4. In a second browser, sign in as another account and open the same card. It is read-only until a physician promotes that account.
5. Open **Care team**, promote the second account to **Physician**, and confirm the board controls unlock (the socket reconnects with the new role).

## Scripts

```sh
npm run dev        # deepspace dev start
npm run validate   # tsc + vitest
npm run lint       # eslint (rules of hooks)
npm run build      # production build
npm run deploy     # deepspace deploy
```

## Notes

- Demo environment. Use fictional patients only; **do not enter real PHI**. This is not a HIPAA-compliant product.
- All patient writes go through `src/actions/index.ts`. The collections deny client creates/updates; server actions carry the caller identity and bypass RBAC deliberately, after checking the caller's role.
- The records, presence and Yjs websocket routes reject tokenless upgrades.
