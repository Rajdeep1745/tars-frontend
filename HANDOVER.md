# TARS Project Handover

## Scope and source of truth

This document reflects the current source tree as inspected on 18 November 2026.

- Frontend repository: `tars-frontend` (this document's repository)
- Backend repository: sibling `tars-backend`
- Active API base: `/api` (not `/api/v1`)

Unconfirmed work is called out explicitly. Do not put credentials, connection strings, API keys, tokens, OTPs, or other secrets in this document or source control.

## Runtime and commands

| Area     | Stack                                            | Entry points                                        |
| -------- | ------------------------------------------------ | --------------------------------------------------- |
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS 3 | `src/app`, `src/features`, `src/lib/api.ts`         |
| Backend  | Node.js, Express 5, Zod, `pg`, Vitest            | `src/index.js`, `src/app.js`, `src/modules`         |
| Database | PostgreSQL and `pgcrypto`                        | `db/migrations`, `db/seeds`, `db/pgadmin-setup.sql` |

Backend scripts:

```text
npm run dev       # node src/index.js
npm start         # node src/index.js
npm test          # vitest run
```

Frontend scripts:

```text
npm run dev       # next dev
npm run build
npm start
npm run typecheck # tsc --noEmit
```

Backend variable names in `.env.example`: `PORT`, `HOST`, `WEB_ORIGIN`, `SESSION_SECRET`, `DATABASE_URL`, and `PAYMENT_SIMULATOR_SECRET`.

`dotenv` is loaded before repositories are required in `src/index.js` and `src/app.js`. `src/shared/db.js#requireDatabase()` requires a configured PostgreSQL pool. `src/index.js` tests database connectivity before listening. The frontend reads `NEXT_PUBLIC_API_URL`, defaulting to `http://localhost:4000/api` in `src/lib/api.ts`.

## Backend architecture

### Application composition

`src/app.js` configures JSON parsing (25 MB limit for base64-encoded appeal evidence), CORS, API mounts, the payment callback, and structured 404 responses.

```text
/api/auth       -> authRouter
/api/dashboard  -> dashboardRouter
/api/admin      -> administrationRouter
/api/manager    -> managerRouter
/api/officer    -> officerRouter
/api            -> ownerRouter
```

The dedicated `/api/manager` mount is required: mounting `managerRouter` at generic `/api` makes its router-wide `area_manager` authorization intercept owner requests. `/api/v1/*` is deliberately a structured 404 compatibility guard; do not revive it without changing client configuration and tests together.

The CORS middleware permits credentials and `GET, POST, PATCH, DELETE, OPTIONS`. Keep `PATCH`: manager appeal decisions depend on browser PATCH preflight.

`src/shared/http.js` returns success as `{ data }` and failures as `{ error: { code, message, fields? } }`.

### Authentication and authorization

Files:

- `src/modules/auth/auth.service.js` — signed session helpers `makeSession`, `verifyToken`, `publicSession`.
- `src/modules/auth/auth.middleware.js` — `authenticate`, `allowRoles`, `readSession`.
- `src/modules/auth/auth.repository.js` — persisted owner OTP challenges.
- `src/modules/auth/staff.repository.js` — staff authentication, manager list/area list, active scope lookup, manager creation.
- `src/modules/auth/auth.routes.js` — endpoint handlers.

`POST /api/auth/staff/login` authenticates active database accounts. It verifies role and, for area managers, an active jurisdiction assignment. Redirects are `system_admin -> /admin`, `area_manager -> /manager`, and `police_officer -> /officer`.

Owner login is mobile + driving licence + OTP:

1. `POST /api/auth/owner/start`
2. `POST /api/auth/owner/verify-otp`

The identity lookup is `owner.repository.js#findOwnerByIdentity`; OTP challenge persistence is through `auth.repository.js#createOwnerChallenge` and `verifyOwnerChallenge`. Delivery remains simulated for development; no SMS provider is integrated.

Other endpoints: `GET /api/auth/session`, `POST /api/auth/logout`.

## API inventory

All paths are relative to `/api`.

### Infrastructure

| Method  | Path                 | Notes                               |
| ------- | -------------------- | ----------------------------------- |
| GET     | `/health`            | API health response                 |
| OPTIONS | Any route            | CORS preflight                      |
| POST    | `/webhooks/payments` | Requires payment callback signature |

### Administrator (`system_admin`)

Router: `src/modules/administration/administration.routes.js`; repository: `administration.repository.js`.

| Method    | Path                              | Notes                                                    |
| --------- | --------------------------------- | -------------------------------------------------------- |
| GET       | `/admin/overview`                 | Overview metrics and recent audit activity               |
| GET, POST | `/admin/violation-types`          | Includes the required fine amount and effective date     |
| PATCH     | `/admin/violation-types/:id`      | Updates violation details, fine fields, or active status |
| GET       | `/admin/areas`                    | Area list                                                |
| GET, POST | `/admin/area-managers`            | Manager list and provisioning                            |
| POST      | `/admin/area-manager-assignments` | Manager jurisdiction assignment                          |
| DELETE    | `/admin/area-managers/:id`        | Deactivates a manager account                            |
| GET       | `/admin/audit-logs`               | Audit trail                                              |

Only the system administrator provisions area managers. `POST /admin/area-managers` uses a transaction to create the account, role, and jurisdiction assignment. Do not add public manager registration.

`GET /admin/overview` returns cards in this order: active violation types, scheduled violation types, active area managers, and deactivated violation types. Active means `is_active=true` with `fine_effective_from <= CURRENT_DATE`; scheduled means `is_active=true` with a later effective date; deactivated means `is_active=false`, regardless of date. The audit event count is no longer an overview card, but recent audit activity and the audit trail remain available. `GET /admin/violation-types` includes `effectiveFrom`; the admin table displays that date in its own **Active from** column for every type, including scheduled types.

### Area manager (`area_manager`)

Router: `src/modules/manager/manager.routes.js`; repository: `manager.repository.js`.

| Method    | Path                                              | Behavior                                    |
| --------- | ------------------------------------------------- | ------------------------------------------- |
| GET       | `/manager/overview`                               | Metrics and recent activity for active area |
| GET, POST | `/manager/officers`                               | Query/list and provision scoped officers    |
| PATCH     | `/manager/officers/:id`                           | Update scoped officer                       |
| GET, POST | `/manager/assignments`                            | List/create officer assignments             |
| GET       | `/manager/reports`                                | Optional `paymentStatus` filter             |
| GET       | `/manager/appeals`                                | Appeals in assigned area                    |
| GET       | `/manager/appeals/:appealId/evidence/:evidenceId` | Jurisdiction-scoped inline evidence view    |
| PATCH     | `/manager/appeals/:id/status`                     | Status + required decision note             |

`manager.routes.js#requireScope` calls `manager.repository.js#findScope` before every manager operation. Managers can only list, update, report on, and retrieve evidence for their assigned area. `assignOfficer` refuses to move an officer with an active assignment in another area. A manager cannot access administrator or owner routes through the server-side role middleware.

`owner.repository.js#updateManagerAppeal` is transactional: it scope-checks the appeal, changes its status, writes `appeal_status_history`, and creates the owner notification. Approved appeals remove the linked challan from owner challan/dashboard/history/payment views and manager violation report totals; the appeal itself remains in appeal history.

Officer provisioning is area-derived: `POST /manager/officers` accepts only name, email, and initial password. The repository resolves the signed-in manager's active area inside its transaction, then creates the police-officer role and active area assignment. Do not reintroduce a client-controlled area ID. The manager form retains its form element before awaiting the create request; this prevents a successful database create from being incorrectly shown as a client-side error when React clears the event reference.

### Police officer (`police_officer`)

Router: `src/modules/officer/officer.routes.js`; repository: `officer.repository.js`.

| Method | Path                                  | Behavior                                                                                                                    |
| ------ | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/officer/overview`                   | Area-scoped field metrics and recent issued records                                                                         |
| GET    | `/officer/violations`                 | Active violation types with the currently effective fine                                                                    |
| GET    | `/officer/vehicles?registration=`     | Normalized registration lookup, documents, and pending challan count                                                        |
| POST   | `/officer/vehicles/:id/verifications` | Persists document-verification outcomes and audit entry                                                                     |
| POST   | `/officer/challans`                   | Transactionally issues an e-challan, snapshots configured fines, records evidence/audit data, and notifies the linked owner |
| GET    | `/officer/challans?q=`                | Officer's own issued challans with current payment status                                                                   |

Every officer endpoint requires an active `officer_area_assignments` record. Challan creation accepts one to ten distinct active violation IDs and up to five base64 PDF, PNG, or JPEG evidence files (15 MB each). Fine totals are calculated server-side; neither the browser nor the officer submits an amount.

### Vehicle owner (`vehicle_owner`)

Router: `src/modules/owner/owner.routes.js`; repository: `owner.repository.js`.

| Method    | Path                            | Notes                                                                      |
| --------- | ------------------------------- | -------------------------------------------------------------------------- |
| GET       | `/dashboard`                    | Owner metrics and linked vehicles                                          |
| GET       | `/vehicles`                     | Linked vehicles                                                            |
| GET       | `/profile`                      | Owner profile                                                              |
| GET       | `/challans`                     | Optional `paymentStatus=pending` or `paymentStatus=paid` filter            |
| GET       | `/challans/:id`                 | Challan detail                                                             |
| GET       | `/vehicles/:id/history`         | Vehicle history                                                            |
| POST      | `/challans/:id/payment-intents` | Start a payment intent                                                     |
| GET       | `/payments`                     | Payment history                                                            |
| GET       | `/payments/:id`                 | Payment detail                                                             |
| GET, POST | `/appeals`                      | POST accepts up to five PDF, PNG, or video files (15 MB each, base64 JSON) |
| GET       | `/notifications`                | Owner notifications                                                        |
| PATCH     | `/notifications/:id/read`       | Mark a notification read                                                   |
| POST      | `/notifications/read-all`       | Mark all notifications read                                                |

The current owner handlers call the PostgreSQL repository. Payment starts are persisted intents; final payment state comes through the callback endpoint. Owner appeals and manager decisions read/write the same persisted data. An owner can submit only one appeal per challan. This includes rejected appeals: the challan remains pending until paid, but it cannot be appealed again.

`src/modules/dashboard/dashboard.routes.js` serves role-aware data under `/api/dashboard`.

## Database

For a **new local development database**, create `tars` and run the single `tars-backend/db/pgadmin-setup.sql` file. It creates the current schema and all demo records in one transaction. No migration or separate seed execution is required. The file includes the three default staff identities, the default owner identity, the default officer's active Bengaluru Central assignment to the default manager, and operational examples for vehicles, documents, violation types, challans, payments, appeals, notifications, and audit history. Run it only on a fresh development database; it is not an upgrade script for an existing environment.

The historical `db/migrations/001_foundation.sql` through `008_merge_fines_into_violation_types.sql` and `db/seeds/001_demo_accounts.sql` through `004_comprehensive_demo.sql` remain in the backend repository for existing deployments and reference. They are not needed after the consolidated setup and must not be layered over it for a new database. Do not load demo records into production.

**Verified locally:** the consolidated script ran twice against a disposable PostgreSQL database without duplicate records. It created seven violation types, nine challans, three payments, four appeals, and four vehicle document records. The default officer's active assignment and the default owner's licence matched the frontend sign-in examples. The disposable database was removed after the test. This does not establish the state of any other database/environment.

## Frontend

### Routes

| Route                                                                        | Page                             |
| ---------------------------------------------------------------------------- | -------------------------------- |
| `/`                                                                          | `src/app/page.tsx`               |
| `/staff/sign-in`                                                             | `src/app/staff/sign-in/page.tsx` |
| `/admin`                                                                     | `src/app/admin/page.tsx`         |
| `/manager`                                                                   | `src/app/manager/page.tsx`       |
| `/officer`                                                                   | `src/app/officer/page.tsx`       |
| `/owner/sign-in`                                                             | `src/app/owner/sign-in/page.tsx` |
| `/owner`, `/owner/vehicles`, `/owner/challans`, `/owner/payments`            | Owner workspace pages            |
| `/owner/history`, `/owner/appeals`, `/owner/notifications`, `/owner/profile` | Owner workspace pages            |

### Feature components

- `src/features/auth/staff-sign-in.tsx` — staff email/password form.
- `src/features/auth/owner-access.tsx` — mobile/licence then OTP flow.
- `src/features/admin/admin-console.tsx` — violation, fine, manager, area, and audit UI.
- `src/features/manager/manager-workspace.tsx` — manager overview, officers, assignments, scoped appeals/evidence links, and reports.
- `src/features/officer/officer-workspace.tsx` — officer field dashboard, vehicle/document lookup, document verification, e-challan issuance/evidence, and issued-challan payment-status table.
- `src/features/owner/owner-workspace.tsx` — owner dashboard, vehicles, status-separated challans/history, payments, evidence-backed appeals, notifications, profile.

The owner sign-in page intentionally uses the staff sign-in’s two-panel structure with owner-specific right-hand content. Do not restore the old standalone modal/card sign-in without a product decision.

### Sidebar and challan UI

All four role workspaces place the account section at the bottom of the sidebar and the full-width logout button beneath it. Admin, owner, manager, and officer desktop sidebars are fixed to the viewport in their workspace components, with hidden sidebar vertical overflow. Main content is offset by `260px` for admin, `lg:ml-[245px]` for manager/officer, and `lg:ml-64` for owner. The decorative **Secure session** pill has been removed from the workspaces. Admin and manager overview screens each have a visible **Overview** page title.

The owner **Selected vehicle** control appears only on My Challans, Violation History, and My Appeals. The choice filters the challan lists and the eligible challan choices in the appeal form; existing appeal history remains visible for all linked vehicles. Dashboard, My Vehicles, Payment History, Notifications, and My Profile have no selector. The sidebar owner name comes from `GET /auth/session`; the full `GET /profile` data is fetched only on My Profile. Appeal status badges center their text and do not stretch to the height of the appeal card heading.

`owner-workspace.tsx#Records` renders responsive challan cards with challan number, vehicle, date/time, venue, violation details, amount, status, and payment button. Cards use a two-column grid from the `md` breakpoint. My Challans requests `paymentStatus=pending`, while Violation History requests `paymentStatus=paid`; approved-appeal challans are excluded by the repository from both.

The My Appeals form includes an accessible Upload evidence control. It accepts up to five PDF, PNG, or video files (15 MB each), lists selected files with removal controls, and exposes a submit loading state. Appeal cards render the challan number in bold, then the appeal reference and complete persisted status/note history. Managers see jurisdiction-scoped evidence links next to the owner's appeal reason.

## Validation performed

### Latest backend test run

```text
cd tars-backend && npm test
```

Result: 12 files passed, with 34 tests passed and one optional database integration test skipped in the standard run. The setup integration test was also run separately against a disposable local PostgreSQL database with `TARS_TEST_SETUP=1`: both tests in that file passed. It verified the full schema and demo counts, default officer assignment, owner licence, and a duplicate-free rerun. Re-run before shipping any later changes.

Current tests are under `tars-backend/tests`:

- `auth.service.test.mjs`
- `persistence.repositories.test.mjs`
- `app.routes.test.mjs`
- `manager.routes.test.mjs`
- `owner.routes.test.mjs`
- `jurisdiction-and-owner-workflows.test.mjs`
- `officer.repository.test.mjs`
- `officer.routes.test.mjs`
- `administration-violations.test.mjs`
- `administration-overview.test.mjs`
- `violation-category-removal.test.mjs`
- `database-setup.test.mjs`

### Recent frontend validation

```text
cd tars-frontend && npm run typecheck
cd tars-frontend && npm run build
cd tars-frontend && npx prettier --check src/features/admin/admin-console.tsx src/features/manager/manager-workspace.tsx src/features/officer/officer-workspace.tsx src/features/owner/owner-workspace.tsx
```

Result: typecheck, production build, and Prettier check passed for the recent workspace changes. The manager overview and owner My Vehicles, Dashboard, and My Appeals pages were inspected in the browser. The manager title, bottom account/logout stack, absence or presence of the vehicle selector, and centered appeal status badge were observed. There is no frontend component test framework configured. Do not run `npm run build` against the same `.next` directory while `next dev` is running: this disrupted the local development page during verification. The dev server was restarted and the page loaded again.

### Local API/database checks

- Active manager records and Bengaluru Central assignments were read successfully.
- After migration 003, `manager.repository.js#overview` produced metrics/activity.
- A fresh manager sign-in followed by `GET /api/manager/overview` returned HTTP 200.

## Unfinished work and cautions

1. **Production OTP:** replace simulated OTP delivery with a real provider, rate limiting, monitoring, and secure production handling.
2. **Existing database upgrades:** `db/pgadmin-setup.sql` is for a new local development database. Existing environments need their own upgrade process using the historical migrations as appropriate to their current state.
3. **E2E testing:** no browser-level suite is present. Add Playwright/Cypress tests for login, owner OTP, manager appeal decisions, and fixed sidebar behavior.
4. **Officer evidence and document data:** the officer workflow is implemented and the setup includes four sample vehicle documents, but no live document-verification provider is integrated. Populate production `vehicle_documents` through a trusted source or future provider adapter; uploaded evidence remains PostgreSQL `BYTEA` in the present capped development workflow.
5. **Evidence storage:** uploaded evidence is currently stored in PostgreSQL as `BYTEA` and sent as base64 JSON. This is appropriate for the present capped development workflow; assess object storage, malware scanning, retention policy, and upload streaming before production use.
6. **Seeds:** development seed files must not be applied blindly to production.
7. **Working tree:** preserve user changes. Never use `git reset --hard`, `git checkout --`, force push, or other destructive operations without explicit approval.
