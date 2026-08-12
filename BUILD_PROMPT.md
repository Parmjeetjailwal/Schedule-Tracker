# CloudOps Daily Schedule Tracker - Build Prompt

Use the following prompt with a coding agent from the root of this repository.

## Prompt

You are a senior full-stack engineer and product designer. Build a polished, production-quality MVP named **OpsDay**, a single-user daily schedule and task tracker for a CloudOps manager. Work directly in the current repository and implement the application end to end; do not stop after producing a plan or mockup.

### Product Goal

Create a multi-page workspace that helps a CloudOps manager plan each day, prioritize personal and operational work, record progress, carry unfinished work forward, and review weekly productivity. Mail and Meetings must appear as polished placeholder pages only. Do not add email/calendar APIs, Microsoft Graph, OAuth, or fake synchronization.

### Technical Stack

- Next.js App Router, React, and strict TypeScript using current stable compatible versions
- pnpm for package management
- Tailwind CSS, shadcn/ui primitives, and Lucide icons
- PostgreSQL with Prisma ORM and a Docker Compose service for local development
- React Hook Form and Zod for forms and validation
- dnd-kit for task reordering and status changes
- date-fns for date handling and rrule for recurring tasks
- Recharts for analytics
- Vitest, React Testing Library, and Playwright for tests
- Server Components by default; use Client Components only for interactive UI
- Server Actions or route handlers for mutations, with all input validated on the server

This is a single-user MVP. Do not add authentication, multi-tenancy, billing, external integrations, or notification services. Include `.env.example`, Prisma migrations, a seed script, and clear setup commands.

### Information Architecture

Build a responsive application shell with these separate routes:

1. `/today` - Daily command center and default route
2. `/planner` - Date-based weekly planner and time-block view
3. `/tasks` - Complete personal and CloudOps task management
4. `/mail` - Designed, read-only placeholder page
5. `/meetings` - Designed, read-only placeholder page
6. `/daily-log` - Accomplishments, blockers, decisions, notes, and handoff
7. `/insights` - Weekly productivity analytics
8. `/settings` - Work hours, week start, default view, and theme preferences

Do not create a marketing landing page. Redirect `/` to `/today`.

### Functional Requirements

**Today**
- Show the selected date, workday progress, current time marker, completion percentage, planned minutes, and completed minutes.
- Include a compact priority queue, a chronological time-block timeline, blocked work, and the latest daily-log notes.
- Provide a global quick-add task control with keyboard and pointer access.
- Support previous/next day navigation and a date picker.

**Planner**
- Show a seven-day strip with workload and completion indicators.
- Display scheduled time blocks for the selected day.
- Allow tasks to be scheduled, reordered, and moved between days without changing layout dimensions.
- Add a deliberate "Carry open tasks forward" action; never move tasks silently.

**Tasks**
- Implement create, read, update, delete, duplicate, complete, reopen, and archive actions.
- Support statuses: Backlog, Planned, In Progress, Blocked, and Done.
- Support priorities: P0 Critical, P1 High, P2 Normal, and P3 Low.
- Include title, description, category, tags, due date, scheduled start/end, estimated minutes, actual minutes, recurrence, subtasks, and completion time.
- Seed CloudOps categories such as Incident, Change, Maintenance, Follow-up, Documentation, Learning, and Personal.
- Provide accessible Board and Table views plus search, filtering, and sorting.
- Use optimistic interaction only when failures are visibly rolled back and explained.

**Daily Log**
- Store one log per date with top focus, accomplishments, blockers, decisions, notes, and next-shift handoff.
- Autosave safely with a visible saved/saving/error state.
- Let users reference tasks completed on that date.

**Insights**
- Calculate charts from persisted data, not hard-coded totals.
- Show seven-day completion rate, planned versus actual time, tasks by category, blocked-task count, and daily workload.
- Include a concise weekly summary with busiest day, strongest completion day, and carried-over task count.

**Mail and Meetings Placeholders**
- Give each route a purposeful visual layout that matches the application shell.
- Show a small static preview and a clear `Placeholder` status, but no active controls that imply data is syncing.
- Do not request permissions, make network calls, or persist mail/meeting records.

### Data Model

Create clear Prisma models for `Task`, `Subtask`, `Tag`, `TaskTag`, `TimeBlock`, `DailyLog`, and `UserPreference`. Use enums where appropriate, timestamps on mutable records, indexes for date/status queries, and referential actions that prevent orphaned data. Keep recurrence generation and daily metrics in isolated, testable domain functions.

### Visual Direction

Use an **operations dispatch board** visual language: precise, information-dense, calm, and distinctive rather than a generic card dashboard.

- Use a light neutral canvas with charcoal text, teal for active states, safety orange for attention, red for blocked/critical work, and green for completion. Do not use a purple-led or dark-slate palette.
- Use Archivo for interface text and IBM Plex Mono for times, labels, and metrics via `next/font`.
- Add a subtle technical grid/tick pattern, fine dividers, compact section numbering, and strong alignment.
- Use a slim icon-and-label sidebar on desktop and a stable bottom navigation on mobile.
- Keep card radius at 8px or less. Avoid excessive cards, nested cards, giant headings, decorative blobs, glassmorphism, and gradients.
- Use Lucide icons instead of custom SVGs. Add tooltips to unfamiliar icon-only controls.
- Use restrained motion for initial page reveal, task completion, drag/drop, and saved states. Respect reduced-motion settings.
- Ensure controls never resize when status, labels, or loading text changes.
- Make desktop and mobile layouts intentional, with no overlap, clipped text, or horizontal page scrolling.

### UX and Reliability

- Include polished loading, empty, validation, success, and recoverable error states.
- Use confirmation for destructive actions and offer undo where practical.
- Meet WCAG AA contrast, keyboard navigation, visible focus, semantic landmarks, and useful accessible names.
- Store and compare dates consistently in the configured local timezone.
- Seed at least seven days of realistic CloudOps tasks, time blocks, and logs so every view is meaningful on first run.
- Do not leave placeholder content on functional routes or ship buttons that do nothing.

### Project Structure and Documentation

Organize code by feature, keep components focused, and isolate database access, validation, date calculations, recurrence, and analytics. Update the README with prerequisites, environment setup, database commands, seed/reset steps, scripts, architecture notes, and the intentional Mail/Meetings limitation.

### Required Verification

Add focused automated coverage for task CRUD, status transitions, recurrence, carry-forward behavior, daily-log persistence, and analytics calculations. Add Playwright flows that create and complete a task, schedule it, move an unfinished task forward, save a daily log, navigate all routes, and verify the mobile layout.

Before finishing, run and fix all relevant checks:

- dependency installation
- database migration and seed
- lint
- TypeScript type check
- unit/component tests
- Playwright tests
- production build

Start the development server, verify the major desktop and mobile screens in a browser, and report the local URL, implemented features, test results, and any genuine limitations. The finished result must be a working application, not only a design or scaffold.