# TARS Web

**Traffic Administration and Regulation System** — a web application for traffic enforcement, jurisdiction management, e-challans, appeals, and vehicle-owner records.

This repository contains the Next.js frontend. It connects to the [TARS API](https://github.com/Rajdeep1745/tars-backend), which persists application data in PostgreSQL. Both repositories are required to use the application.

## Features

| Workspace            | Capabilities                                                                                                                                         |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| System administrator | Overview, violation types and effective-dated fines, scheduled fine changes, areas, manager accounts and assignments, audit trail                    |
| Area manager         | Overview, officer provisioning and assignments, scheduled officer activation, area challans, appeals and evidence review, reports, activity timeline |
| Police officer       | Overview, vehicle lookup, document verification, vehicle violation history, challan issuance with evidence, issued-challan search                    |
| Vehicle owner        | Overview, linked vehicles and documents, challans, simulated payments, appeals and status history, payment history                                   |

Each role also has an account-specific notification inbox accessed through the bell beside the page heading. Payment History is the owner's final sidebar item. Notifications have no sidebar tab, and managers have no separate violation-types page.

## Technology

- Next.js 15 App Router, React 19, and TypeScript
- Tailwind CSS 3 with shared theme tokens
- Font Awesome icons
- Cookie-authenticated requests to the Express API
- Prettier for formatting

## Prerequisites

- Node.js 20 or newer and npm
- PostgreSQL with the `pgcrypto` extension available
- A local checkout of the backend next to this repository

Expected directory layout:

```text
TARS/
  tars-backend/
  tars-frontend/
```

```bash
git clone https://github.com/Rajdeep1745/tars-backend.git
git clone https://github.com/Rajdeep1745/tars-frontend.git
```

## Local setup

### 1. Prepare the database

Create a PostgreSQL database named `tars`. For a **fresh database**, connect pgAdmin Query Tool to it and run these backend scripts in order:

1. `db/pgadmin-setup.sql` — current schema, notification functions/triggers, and administrator account.
2. `db/master-seed.sql` — optional development accounts and sample records.

See [backend database setup](https://github.com/Rajdeep1745/tars-backend#database-setup) for command-line equivalents and existing-database migration instructions. Do not use the fresh setup script as an upgrade procedure.

### 2. Configure and install the API

From `tars-backend`, copy `.env.example` to `.env`, set `DATABASE_URL`, and replace the example `SESSION_SECRET`. Keep `WEB_ORIGIN=http://localhost:3000` for the default frontend port.

```bash
cd tars-backend
npm ci
```

### 3. Configure and install the frontend

From `tars-frontend`, copy `.env.example` to `.env.local`:

```powershell
Copy-Item .env.example .env.local
```

On Bash, use `cp .env.example .env.local` instead.

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

```bash
npm ci
npm run both
```

`npm run both` starts the frontend and the sibling backend. Open [TARS](http://localhost:3000); the [API health endpoint](http://localhost:4000/api/health) should respond with a healthy service payload.

To run the services separately, use `npm run dev` in each repository. Backend source and environment changes are watched by nodemon; Next.js handles frontend source updates. The frontend's nodemon command also watches its configuration and environment files.

## Configuration

| Variable              | Purpose                                                                | Default                     |
| --------------------- | ---------------------------------------------------------------------- | --------------------------- |
| `NEXT_PUBLIC_API_URL` | API base URL, including `/api`; exposed to the browser                 | `http://localhost:4000/api` |
| `NEXT_DIST_DIR`       | Optional Next.js output directory for an isolated build or dev session | `.next`                     |

The API's `WEB_ORIGIN` must exactly match the frontend origin, including its port. Restart affected processes after changing environment variables. `NEXT_PUBLIC_API_URL` is incorporated into production client bundles, so rebuild when changing it for a deployed frontend. Do not put secrets in `NEXT_PUBLIC_*` variables.

## Sign-in and demo accounts

Use `/staff/sign-in` for administrators, managers, and officers, or `/owner/sign-in` for owners. Staff enter their mobile number; owners also enter their driving licence number. Successful verification opens the appropriate `/overview` page.

| Role             | Development mobile | Driving licence    |
| ---------------- | ------------------ | ------------------ |
| Administrator    | `0000000000`       | Not required       |
| Assigned manager | `0000000004`       | Not required       |
| Assigned officer | `0000000005`       | Not required       |
| Vehicle owner    | `9876543210`       | `KA01 20210001234` |
| Vehicle owner    | `9888800001`       | `KA01 20220005678` |

The fresh schema creates only the administrator. Other examples require the master seed. A six-digit development OTP appears on the sign-in screen and expires after five minutes. Production OTP delivery is not configured. Managers need an active area assignment; officers need an active assignment and an enabled account.

## Notifications

The bell shows the current user's unread count. Selecting it opens a compact, full-width list with status/type filters, newest/oldest/unread-first sorting, and pagination. Selecting a row marks it read and follows its relevant destination. The envelope button marks an item read without opening it; **Mark all as read** updates the whole inbox.

| Recipient     | Events                                                                                                |
| ------------- | ----------------------------------------------------------------------------------------------------- |
| Administrator | Scheduled violation types and fine changes becoming active; scheduled managers becoming active        |
| Manager       | Scheduled officers becoming active; scheduled violation/fine updates; area assignment; owner appeals  |
| Officer       | Assignment to an area or a new area manager                                                           |
| Owner         | New challans, expired documents, appeal submission/status updates, and simulated-payment confirmation |

The bell and inbox refresh every 30 seconds. Scheduled events and document expiry are generated by the backend while the API is running. A document remains valid through its expiry date in Asia/Kolkata; expiry notifications begin the following day. Fine/rule notices for managers stay in the inbox. Delivery is in-app; SMS is not connected.

## Application behavior

- Fine changes apply according to their effective dates. Existing challans keep their issued fine snapshots.
- Future manager/officer assignments remain scheduled until their start dates.
- Owners can add vehicles, upload documents, and filter challans by linked vehicle. Documents include driving licence, registration, insurance, pollution certificates, and custom document types.
- Each challan accepts one owner appeal. Managers review appeals within their assigned area; rejection requires a note. Approved appeals remain in appeal history and remove the challan from applicable owner/payment and report views.
- Payments use a local simulation that records a payment and marks the challan paid. No real money is collected.
- Shared role-layout providers retain completed server responses during navigation and revalidate them in the background. Unsaved officer forms and vehicle selections reset when leaving their page.
- The landing-page health indicator checks API liveness on entry and every 15 minutes, with a 10-second timeout. It displays Checking System, System Operational, or Server Unavailable.

## Development commands

| Command                | Purpose                                 |
| ---------------------- | --------------------------------------- |
| `npm run dev`          | Start the frontend development server   |
| `npm run both`         | Start this frontend and the sibling API |
| `npm run typecheck`    | Check TypeScript without emitting files |
| `npm run build`        | Create a production build               |
| `npm start`            | Serve an existing production build      |
| `npm run format:check` | Check project formatting                |
| `npm run format`       | Format the project with Prettier        |

Stop `next dev` before building into the same output directory. If using `NEXT_DIST_DIR` to isolate builds, use the same value when serving that build.

Backend functional tests run from `tars-backend`; see its [test instructions](https://github.com/Rajdeep1745/tars-backend#testing). The existing frontend officer harness can be invoked with `node --test tests/officer-workspace.test.cjs`, but it currently references the removed `src/features/officer/officer-workspace.tsx` and needs updating for the current route structure. The latest project-wide formatting check also reports unrelated existing files; changed notification/alignment files were formatted separately.

## Project structure

```text
src/
  app/                 App Router pages and role-specific workspace hooks/shells
    admin/             Administrator pages
    manager/           Area-manager pages
    officer/           Enforcement pages
    owner/             Vehicle-owner pages
    staff/sign-in/     Staff authentication
  components/          Notifications, alerts, health status, metrics, shared data
  features/            Authentication, vehicle/document forms, evidence preview
  lib/                 API client and shared helpers
  styles/              Theme tokens
  app/globals.css      Global styling and Tailwind directives
tests/                 Existing functional harnesses
docs/                  Supporting frontend documentation
```

## Troubleshooting

| Symptom                                                        | Check                                                                                            |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Sign-in or workspace requests fail                             | API availability, database setup, role assignment, and configured API URL                        |
| Requests fail with a CORS or cookie error                      | Matching `WEB_ORIGIN` and frontend origin; consistent hostnames such as `localhost`              |
| New notifications do not arrive                                | Apply backend migration 003 on existing current-schema databases and keep the API worker running |
| Build errors reference deleted routes or missing `.next` files | Stop processes sharing that output folder, then regenerate the build cache                       |
| Health pill is green but a database-backed screen fails        | `/api/health` reports API liveness; it does not query PostgreSQL on every check                  |

## Further documentation

- [Backend repository](https://github.com/Rajdeep1745/tars-backend)
- [Development handover](HANDOVER.md) — verified implementation state, check history, and unfinished work
- [Frontend plan](docs/frontend-plan.md) — planning context; current source and handover take precedence where older details differ
