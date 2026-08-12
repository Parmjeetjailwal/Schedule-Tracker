# OpsDay — CloudOps daily schedule tracker

A single-user workspace for a CloudOps manager to plan each day, track operational
and personal work, record a daily log, and review weekly productivity.

Built as a multi-page application with an "operations dispatch board" interface:
dense, precise, and calm rather than a generic card dashboard.

---

## Prerequisites

| Requirement | Version used | Notes |
| ----------- | ------------ | ----- |
| Node.js | 20 or newer (built on 24.18) | |
| pnpm | 11.x | `corepack enable pnpm` |

No Docker, database server, or cloud account is required.

## Quick start

One command checks your toolchain, installs anything missing, prepares the
database, and launches the app:

```bash
./start.sh
```

| Command | Effect |
| ------- | ------ |
| `./start.sh` | Install, migrate, seed on first run, start the server in the background |
| `./start.sh restart` | Stop the running server, then start again |
| `./start.sh stop` | Stop the server on the port |
| `./start.sh status` | Show what is running on the port |
| `./start.sh logs` | Follow the server output |

| Flag | Effect |
| ---- | ------ |
| `--fresh` | Reset the database and reseed (destructive, asks first) |
| `--build` | Production build, then serve |
| `--no-start` | Prepare everything but do not launch |
| `--foreground` | Run attached to the terminal instead of in the background |
| `--force` | If the port is busy, stop that server and continue |
| `--e2e-deps` | Also install Playwright browsers and system libraries |
| `--yes` | Never prompt |

Set `PORT=3001` to run alongside another server.

The server runs **in the background** by default: the script waits until the app
actually responds, prints the URL, and returns your prompt. The server keeps
running after the script exits — use `./start.sh logs` to watch output and
`./start.sh stop` to shut it down. Output is written to `.logs/dev.log`.
Pass `--foreground` for the classic attached behaviour with Ctrl+C to stop.

The script installs Node.js (via nvm, no root needed) and pnpm if they are
missing, and it only seeds a database it created itself — existing data is never
overwritten unless you pass `--fresh`.

It also refuses to build while a server is holding the port, because replacing
`.next` underneath a running server produces a half-written build and 500s on
every route.

## Manual setup

```bash
corepack enable pnpm      # if pnpm is not already available
pnpm install
cp .env.example .env      # sets DATABASE_URL
pnpm exec prisma migrate dev
pnpm run db:seed
pnpm dev
```

Open <http://localhost:3000>. The root URL redirects to your configured default
view (Today out of the box).

The seed creates roughly two weeks of realistic CloudOps data — tasks, time
blocks, and daily logs — so every screen is meaningful on first run.

## Environment

`.env` holds a single variable:

```env
DATABASE_URL="file:./dev.db"
```

## Database commands

| Command | Purpose |
| ------- | ------- |
| `pnpm exec prisma migrate dev` | Apply migrations and regenerate the client |
| `pnpm run db:seed` | Load the demo dataset (clears existing rows first) |
| `pnpm run db:reset` | Drop, re-migrate, and re-seed |
| `pnpm run db:generate` | Regenerate the Prisma client |
| `pnpm run db:studio` | Browse data in Prisma Studio |

## Scripts

| Command | Purpose |
| ------- | ------- |
| `pnpm dev` | Development server |
| `pnpm build` | Production build |
| `pnpm start` | Serve the production build |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript, no emit |
| `pnpm test` | Vitest unit, component, and integration tests |
| `pnpm test:watch` | Vitest in watch mode |
| `pnpm test:e2e` | Playwright end-to-end tests |

---

## Routes

| Route | Purpose |
| ----- | ------- |
| `/today` | Day signal metrics, priority queue, timeline, blocked work, log snapshot |
| `/planner` | Week strip, drag-and-drop day plan, backlog, time blocks, carry-forward |
| `/tasks` | Full register with board and table views, search, filters, sorting, archive |
| `/mail` | **Placeholder** — static layout only |
| `/meetings` | **Placeholder** — static layout only |
| `/daily-log` | Autosaving log: focus, accomplishments, blockers, decisions, notes, handoff |
| `/insights` | Seven-day completion, planned vs recorded effort, category mix, summary |
| `/settings` | Work hours, week start, default view, theme |

### Theme

A dark-mode toggle sits at the bottom of the sidebar (and in the mobile toolbar).
It applies instantly and persists to the database, so the server renders the
correct theme on the next load with no flash. Settings has the same control.

### Resizable layout

Two dividers can be dragged, and both remember their position in `localStorage`:

- **Sidebar width** — drag its right edge (200–380px)
- **Column split** — drag the divider between the main columns on Today

Both are keyboard accessible: focus the divider and use the arrow keys (hold
Shift for larger steps), `Home`/`End` for the extremes, or `Enter` to reset.
Double-clicking a divider also resets it. Dividers are hidden below the `xl`
breakpoint, where panels stack instead.

### Mail and Meetings are intentionally placeholders

These two routes render a static, clearly labelled example layout. By design they
do **not** connect to any mail or calendar provider, request permissions, make
network calls, or store records. They exist so the workspace navigation and
layout stay complete. Anything needing action should be captured as a task.

---

## Architecture

```
prisma/
  schema.prisma        Data model
  seed.ts              Demo dataset
src/
  app/
    (app)/             Application shell + one folder per route
    layout.tsx         Fonts, theme class, toaster
  components/
    shell/             Sidebar, mobile nav, topbar, quick add, theme toggle
    ui/                Radix-based primitives (button, dialog, select, panel, …)
  features/
    tasks/             Queries, server actions, mappers, task components
    planner/           Planner board, timeline, time blocks, carry-forward
    daily-log/         Log queries, actions, autosaving form
    insights/          Chart components
    settings/          Preference queries, actions, form
    placeholders/      Shared framing for Mail and Meetings
  lib/                 Pure domain logic and shared infrastructure
tests/
  unit/                Pure functions and component tests
  integration/         Server actions against a real test database
  e2e/                 Playwright flows
```

### Key decisions

**Calendar days are stored as `YYYY-MM-DD` strings.** Planned dates, due dates,
time blocks, and daily logs are keyed by a day string rather than a timestamp, so
a day never shifts when the runtime timezone differs from the user's local
timezone. Helpers live in `src/lib/date.ts`.

**Domain logic is isolated and pure.** Date maths (`lib/date.ts`), recurrence
(`lib/recurrence.ts`), and analytics (`lib/metrics.ts`) take plain values and
return plain values, so they are directly unit-testable without a database.

**Mutations go through validated server actions.** Every action in
`features/*/actions.ts` parses its input with a Zod schema before touching the
database and returns a `{ ok: true } | { ok: false, error }` result rather than
throwing. Forms use React Hook Form with a UI-facing schema that is mapped to the
server schema on submit.

**Optimistic updates always roll back visibly.** Status toggles and drag-and-drop
apply immediately, then restore the previous state and show an explanatory toast
if the server rejects the change.

**Recurrence spawns forward, never retroactively.** Completing a recurring task
creates the next occurrence via RRULE, guarded against duplicates.

**Carrying work forward is explicit.** Unfinished tasks are never moved
automatically; the Planner and Today surfaces offer a confirmed bulk action that
records how many times each task has been carried.

---

## Testing

```bash
pnpm test        # 95 unit, component, and integration tests
pnpm test:e2e    # Playwright flows (see caveat below)
```

Unit tests cover date handling, recurrence, analytics, and validation.
Component tests cover the task row. Integration tests run the real server actions
against a dedicated SQLite file (`prisma/test.db`), covering task CRUD, status
transitions, recurrence spawning, carry-forward, daily-log persistence, and
preferences. The dev database is never touched by tests.

Playwright covers task capture and completion, editing, validation, scheduling,
carry-forward, daily-log save and reload, insights rendering, full route
navigation, and the mobile layout. It boots its own server against
`prisma/e2e.db`.

### Playwright system dependencies

Chromium needs a few shared libraries that must be installed with root
privileges. On Debian/Ubuntu:

```bash
sudo pnpm exec playwright install-deps chromium
# or:
sudo apt-get install -y libnss3 libnspr4 libasound2t64
```

Without these, `pnpm test:e2e` fails at browser launch with
`Target page, context or browser has been closed`.

---

## Known limitations

- **SQLite instead of PostgreSQL.** The app uses SQLite through Prisma because it
  needs no server or container and suits a single-user local workspace. To move to
  PostgreSQL, change the `datasource` provider in `prisma/schema.prisma`, point
  `DATABASE_URL` at your instance, and re-run `prisma migrate dev`. Because SQLite
  has no native enums, status, priority, and time-block kind are stored as strings
  and validated by the Zod schemas in `src/lib/validation.ts`.
- **Single user, no authentication.** There are no accounts, roles, or tenancy.
- **Mail and Meetings hold no data**, as described above.
- Times are interpreted in the machine's local timezone; there is no per-user
  timezone setting.
