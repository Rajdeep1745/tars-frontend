# TARS Frontend Handover

## Latest handover - 5 December 2026

### README refresh

Both project READMEs were rewritten against the current source, package scripts, environment examples, SQL setup/migrations, and development seed. They now cover role capabilities, installation, configuration, demo sign-in, notification events/read actions, scheduling, payments/appeals, project structure, checks, troubleshooting, and current external-integration limitations. The backend guide distinguishes fresh setup from existing-database upgrades, retains the historical fine-migration context, documents migration 003 and disposable database test flags, corrects the fresh administrator name to Jinea Saha, and removes the unused payment-secret setup requirement. The frontend guide reflects bell-only notification navigation, Payment History last, the removed manager rules page, and current header/button alignment. The existing three-tab alignment details below remain current.

This was documentation-only: only the two READMEs and two handovers were edited. Runtime, SQL, environment files, and test code were unchanged. README details were checked against local source; no application build, runtime test suite, browser session, database write, commit, or push was performed. Markdown formatting, local document links, and documentation whitespace were checked for this refresh. Earlier build/test results below describe prior implementation checks.

Project instruction update: the root `AGENTS.md` handover rules were revised at the user's request, including the commit-message treatment of routine handover updates. This documentation-only change did not modify runtime code or test code, and no runtime checks were rerun.

This section and the shared-notification section below supersede older routing/navigation summaries where they conflict. The notification implementation and requested UI corrections remain uncommitted in the two existing working trees. Preserve unrelated user changes, including the existing backend API guard removal and frontend lockfile/test-placeholder changes. No commit or push was made.

### Final three-tab button alignment

The latest UI adjustment is limited to the three tabs pictured by the user: My Vehicles (`/owner/vehicles`), Areas (`/admin/areas`), and Officer Assignments (`/manager/officers`). Add vehicle, Add area, and Assign/Create now align vertically with their notification bells. The bell positions are unchanged. The only implementation files changed for this final adjustment are frontend `src/app/owner/_components/workspace.tsx` (the vehicle-view-only add control), `src/app/admin/areas/page.tsx`, and `src/app/manager/officers/page.tsx`. No other tab, notification behavior, API, schema, or test code changed for this adjustment.

TypeScript, Prettier checks for those three files, and Git whitespace checks passed. Browser review against the existing local frontend on port 3000 confirmed the Add area alignment visually and measured the rendered control positions on all three tabs: the vehicle and officer action centers match their bell centers; Add area's center differs by less than one pixel. Later screenshot capture was unavailable, so the vehicle/officer checks used the actual rendered DOM and bounding rectangles. No forms were submitted to create or modify project records. No production build or backend suite was rerun after this styling-only adjustment; the build and 11 functional-test results below belong to the preceding notification correction.

### Commit scope

At the user's request, this handover refresh is supporting documentation for the notification implementation and UI corrections. Include it with that work when committing; do not count or describe the refresh as a separate completed task or make a separate task/commit for it. No commit is requested by this handover update.

This refresh inspected both Git working trees and the three current UI implementations. Only the two handover documents were edited for the refresh; documentation formatting/whitespace checks are the only checks run for it.

## Shared notifications - 5 December 2026

Follow-up correction: notification bells now sit inside page heading areas and do not add a separate row. Notifications are accessible from the bell, with no notification sidebar item for any role. The extra manager violation-types page and its API were removed at the user's request; fine/rule notifications stay in the inbox. Payment History remains the owner's last sidebar item. The follow-up passed all 11 notification integration tests and a clean production build. Browser review verified the owner, manager, officer and administrator heading/sidebar corrections, manager heading actions, and the owner inbox at desktop and mobile widths. No UI test code was added.

Implemented a shared in-app notification inbox and bell for administrators, managers, officers and owners. The owner inbox was replaced while preserving its existing persisted notifications. Payment History is now the owner's final sidebar item. The shared list supports status/type filters, newest/oldest/unread ordering, 25-row pagination, an envelope action to mark read without navigating, and mark-all-read. Bells and inboxes refresh every 30 seconds. Fine/rule messages remain in the manager notification inbox; no separate manager violation-types page is provided.

The additive `db/migrations/003_shared_notifications.sql` upgrade was applied to the local development database and is included in fresh setup. Other databases need that upgrade before running the updated API. PostgreSQL triggers capture assignment, fine schedule and appeal events transactionally. Durable jobs deliver scheduled manager/officer/violation activations; schedule edits and deletions replace/cancel pending jobs. The API worker delivers activations and expired documents at startup and every 30 seconds, with duplicate prevention. Document validity is inclusive through its date in Asia/Kolkata. Existing owner challan, simulated-payment, appeal-submission and appeal-status writes remain in place. SMS delivery remains unconfigured.

The notification table's legacy `owner_id` column now identifies every role's recipient. Deleting an account cascades its notifications, preserving existing manager-deletion behavior. Shared endpoints live in `src/modules/notifications` in the backend and the shared UI is `src/components/notifications.tsx` in the frontend. Legacy owner `GET /api/notifications` retains its array response; new pages use `/api/notifications/inbox`.

Verification: 11 new functional integration tests passed in disposable PostgreSQL databases. The full backend run had 68 passed, two optional database tests skipped and one pre-existing failure: `/api/v1/health` returns 401 because its guard was already removed in the working tree before this task; that user change was preserved. The frontend's existing six officer VM tests fail because they still read the previously removed `src/features/officer/officer-workspace.tsx`; no UI test code was added or changed. TypeScript and production builds passed. Changed-file formatting and Git whitespace checks passed; frontend-wide formatting still reports 10 unrelated existing files. Browser review covered all four role inboxes, owner challan navigation, unread empty state, and desktop/mobile layouts. Review servers used process-only overrides on ports 4002 and 3001; environment files were unchanged.

Updated on 4 December 2026. Backend details are in `../tars-backend/HANDOVER.md`. Keep credentials, tokens, and other secrets out of source control. Preserve user changes in both working trees.

This handover includes chronological history. Read Latest verified state first for the current routing, page ownership, navigation snapshots, officer form reset, inline Tailwind and live health indicator. Older dated sections retain the fine/appeal and owner workflow history; they do not override the current summary.

## Latest verified state - 4 December 2026

This section supersedes earlier chronological notes about route ownership, officer drafts, styling variables, migration tracking and validation.

### Sidebar navigation without flashes

Sidebar navigation no longer resets each workspace to empty data and a loading screen. Each role layout mounts WorkspaceDataProvider from src/components/workspace-data.tsx, keeping the last completed server responses available across that role's routes. Pages initialize from these snapshots and revalidate in the background; aria-busy exposes refresh work without replacing populated content. Initial entry still has its loading state. Manager first-page challan/activity results are reused on return visits; filters and pagination remain local. Owner payments, appeals and notifications are loaded alongside its initial workspace data so their first sidebar visit is ready; optional failures do not fail unrelated sections. A selected-vehicle dashboard response does not replace the unfiltered overview snapshot.

These snapshots contain fetched data only: officer vehicle lookup results, violation selections, evidence and unsaved inputs remain local and reset on navigation. Snapshots are scoped to the mounted role layout, discarded when leaving it, and reset across owner sign-in (which shares the owner layout). No browser storage or global cross-session cache is used. No screen JSX moved back out of its route page.

Authenticated browser checks visited every role's sidebar sections and observed no whole-workspace loading fallback during transitions, with account identities retained. Officer location reset was separately confirmed after navigating away and back. No operational form was submitted. TypeScript, the production build, changed-file Prettier and Git whitespace checks passed; no test code was changed. The frontend-wide formatting check still reports 11 unrelated existing files. The existing backend suite was not rerun for this frontend-only navigation fix.

### Routing and page ownership

Every sidebar section has a concrete Next.js App Router page under src/app/<role>/<section>/page.tsx. Screen JSX and page-specific panels live in those pages; shared hooks, shells, types, dialogs and reusable UI live in each role's _components/workspace.tsx. The former four src/features role workspace modules were removed. Files remain TypeScript page.tsx, matching the project.

All role roots redirect to their /overview route. Staff OTP verification returns /admin/overview, /manager/overview or /officer/overview; owner sign-in and signup return /owner/overview. Owner Dashboard is now labeled Overview. Sidebar links expose aria-current, and My Vehicles remains active on nested document routes. No backend authorization or business rules changed.

### Officer state and inline Tailwind

OfficerDraftProvider was removed at the user's request. The officer layout now shares fetched workspace data only through WorkspaceDataProvider. Vehicle selection, registration, violation selections/search, location, observations and evidence are local to each page's workspace-hook instance and clear when leaving that section. Vehicle details does not carry a vehicle into issuance; its button reads Issue e-challan. Historical draft-retention checks below predate this removal.

The large adminShellClass selector bundle was removed. Admin sidebar, tables, audit, dialogs and responsive/state styling now use utilities directly on their JSX elements. Static input/button class variables in staff sign-in, owner vehicle/document forms and officer issued-challan filters were also inlined. Existing themes, global CSS and business logic were preserved.

### Live backend health pill

src/components/backend-health.tsx provides BackendHealthProvider and BackendHealthPill. The root layout mounts the provider once per browser document/app session, including direct entry to a role page. It checks immediately, then every 15 minutes while the app is open. A new document/reload starts a fresh check. Client-side route navigation retains the provider and does not restart polling. Returning to a suspended tab triggers a check if the previous check is overdue.

The homepage pill's current labels are **Checking System…** (amber), **System Operational** (green), and **Server Unavailable** (red). These labels include the user's latest copy edits, verified from source during the handover refresh. The earlier browser review used the original sentence-case labels and Backend unavailable wording; the copy edits were not separately reviewed in the browser. It has a polite, atomic status announcement and a decorative dot; status is conveyed through both text and color. Health uses the existing API base and api helper, GET /health with cache disabled, validates service=tars-api and status=ok, and treats HTTP errors, invalid responses, network/CORS failures and a 10-second timeout as unavailable. Requests do not overlap, and the timer, visibility listener and active request are cleaned up on unmount. No health status is persisted in browser storage.

The existing backend health route reports API liveness, not per-request database readiness. No endpoint or database changes were needed. Correct NEXT_PUBLIC_API_URL and backend WEB_ORIGIN remain necessary for browser access.

### Preserved functional details

Current/pending fine controls and cancellation remain intact, including the user's Cancel/Confirm labels and Keep change. Manager appeal notes are optional for Under Review/Approved; Rejected still requires five trimmed characters. The removed helper text stays removed, with no dangling aria-describedby. The prior read-only database check confirmed the final fine schema locally; no new schema check or migration was performed in this task. Backend migrations 001/002 are now tracked in Git, superseding earlier untracked-file warnings.

## Current validation and follow-up

### Handover refresh

This documentation-only refresh compared both handovers with the current role routes/layouts, WorkspaceDataProvider, BackendHealthProvider, API health response, OTP destinations and Git status. No application code, test code, environment file or database record was changed, and no build, TypeScript check, test suite or browser review was rerun. The checks below are the earlier executed implementation results. Prettier and whitespace checks were run for this documentation refresh.

The frontend working tree contains the health-pill and navigation changes. Include the untracked src/components/backend-health.tsx, src/components/workspace-data.tsx and admin/manager/owner layout.tsx files when committing, along with the modified role hooks, officer layout, manager list pages, root layout/homepage and handovers. The existing deletions of src/features/.gitkeep and src/lib/.gitkeep were left untouched. Backend runtime source is unchanged by the health/navigation follow-ups; its handover is modified. Backend migrations 001/002 are already tracked. No commit or push was made during this refresh.

### Earlier implementation checks

For the health-pill change, TypeScript, the production build and changed-file formatting passed. The backend suite was rerun: 58 passed, two optional database cases skipped. Live browser review used an isolated API on port 4002 and frontend on 3001, via temporary process environment overrides. It confirmed green status with the API running and red status after the review API stopped, and visually inspected desktop and 390px mobile rendering without horizontal page overflow. The user's existing backend on port 4000 was left running. The 15-minute timer and suspended-tab logic were inspected from source; no full 15-minute wait or timeout simulation was performed. No test code was added or changed.

Earlier checks in this conversation verified all four login destinations and sidebar routes, page refresh/deep links, owner document refresh, officer form reset, and inline admin styling/modal/mobile rendering. Earlier production builds passed after the route migration. The frontend officer VM harness still references the removed workspace file and needs an authorized update; it was not rerun for the health-pill change. The final project-wide Prettier check reports 11 unrelated existing files; changed files pass. Historical validation sections describe their own runs and do not imply reruns.

## Runtime

Next.js 15, React 19, TypeScript, Tailwind CSS 3. Entry points are `src/app`, `src/features`, and `src/lib/api.ts`. The frontend reads `NEXT_PUBLIC_API_URL`, defaulting to `http://localhost:4000/api`. The active API base is `/api`.

```text
npm run dev
npm run build
npm start
npm run typecheck
```

## Frontend

### Routes

| Route                                                                      | Page                              |
| -------------------------------------------------------------------------- | --------------------------------- |
| `/`                                                                        | `src/app/page.tsx`                |
| `/staff/sign-in`                                                           | `src/app/staff/sign-in/page.tsx`  |
| `/admin/overview`, `/admin/violation-types`, `/admin/areas`                | Administrator sections            |
| `/admin/area-managers`, `/admin/audit-trail`                               | Administrator sections            |
| `/manager/overview`, `/manager/officers`, `/manager/challans`              | Manager sections                  |
| `/manager/appeals`, `/manager/reports`, `/manager/activity`                | Manager sections                  |
| `/officer/overview`, `/officer/vehicle-details`                            | Officer sections                  |
| `/officer/issue-challan`, `/officer/issued-challans`                       | Officer sections                  |
| `/admin`, `/manager`, `/officer`, `/owner`                                 | Redirect to role overview         |
| `/owner/sign-in`                                                           | `src/app/owner/sign-in/page.tsx`  |
| `/owner/overview`, `/owner/vehicles`, `/owner/challans`, `/owner/payments` | Owner workspace pages             |
| `/owner/appeals`, `/owner/notifications`                                   | Owner workspace pages             |
| `/owner/vehicles/[id]/documents`                                           | Owner document list and upload    |
| `/owner/history`                                                           | Legacy route, absent from sidebar |

### Feature components

- `src/features/auth/staff-sign-in.tsx` — staff mobile and OTP form.
- `src/features/auth/owner-access.tsx` — mobile/licence then OTP flow.
- `src/components/backend-health.tsx` — root session health polling and homepage status pill.
- `src/components/workspace-data.tsx` — role-layout response snapshots for smooth navigation; excludes unsaved forms and officer vehicle lookup state.
- `src/app/{admin,manager,officer,owner}/layout.tsx` — mounts each role's response snapshot scope. Owner sign-in resets that scope.
- `src/app/admin/*/page.tsx` — admin screens; `_components/workspace.tsx` owns shared data, shell and dialogs.
- `src/app/manager/*/page.tsx` — manager screens; `_components/workspace.tsx` supplies shared data, shell and dialogs.
- `src/components/metric-card.tsx` — shared white-to-blue metric card still used by the manager and officer dashboards; the owner dashboard has its own summary and compact lists.
- `src/app/officer/*/page.tsx` — officer screens; `_components/workspace.tsx` supplies page-local state and shared UI.
- `src/features/officer/officer-document-preview.tsx` — scoped image/PDF preview and download for officer document review.
- `src/app/owner/*/page.tsx` — owner screens; `_components/workspace.tsx` supplies shared data and UI.
- `src/features/owner/owner-documents.tsx` — document list, upload/update modal, current status, and preview.
- `src/features/owner/owner-add-vehicle.tsx` — vehicle creation dialog with optional documents.

The owner sign-in page intentionally uses the staff sign-in’s two-panel structure with owner-specific right-hand content. Do not restore the old standalone modal/card sign-in without a product decision.

### Sidebar and challan UI

All four role workspaces place the account section at the bottom of the sidebar and a red, full-width logout button beneath it. Admin, owner, manager, and officer desktop sidebars are fixed to the viewport in their workspace components, with hidden sidebar vertical overflow. Main content is offset by `260px` for admin, `lg:ml-[245px]` for manager/officer, and `lg:ml-64` for owner. The decorative **Secure session** pill has been removed from the workspaces. Admin and manager overview screens each have a visible **Overview** page title.

The owner **Selected vehicle** control appears on My Challans and My Appeals. It filters challans and eligible appeal choices; existing appeal history remains visible for all linked vehicles. Dashboard, My Vehicles, Payment History, and Notifications have no selector. Violation History and My Profile were removed from owner navigation. The sidebar owner name comes from `GET /auth/session`. Appeal status badges center their text and do not stretch to the height of the appeal card heading.

`src/app/owner/_components/workspace.tsx#Records` renders responsive challan cards with challan number, vehicle, date/time, venue, violation details, amount, status, and payment button. Cards use a two-column grid from the `md` breakpoint. My Challans has vehicle, search, and Paid/Unpaid filters; approved-appeal challans are excluded by the repository. The old `/owner/history` route remains in the project as a legacy route, but it is no longer linked from owner navigation.

The My Appeals form includes an accessible Upload evidence control. It accepts up to five PDF, PNG, or video files (15 MB each), lists selected files with removal controls, and exposes a submit loading state. Appeal cards render the challan number in bold, then the appeal reference and complete persisted status/note history. Managers see jurisdiction-scoped evidence links next to the owner's appeal reason.

## Alerts

`src/components/alert-provider.tsx` provides `useAlert().showAlert(type, message)` to all routes from the root layout. Types are `danger`, `success`, and `info`; each alert enters from the right, remains for three seconds, then exits right. Action feedback in auth and the role workspaces uses this provider. Keep field validation and retry controls near the related form or content.

## Admin manager and overview updates

The admin overview groups active, scheduled, and deactivated violation counts in one catalogue panel, shows managers with area assignments separately, and keeps recent audit activity below. It uses `/admin/overview`.

Removing a manager through the admin UI permanently deletes the manager user and their area manager assignment. Officers retain their area assignments. Audit events remain. Editing a manager's area offers **Remove assignment**, which deletes the manager assignment but keeps the account; the manager cannot sign in until reassigned. Failed manager creation or assignment requests keep the modal open.

### Latest administration follow-up

The requirements baseline is `C:\Users\Dell\Desktop\SE lab\Gr07_Assign2.3Final.pdf`. FR-9 covers creating manager credentials and FR-10 covers area assignment; neither specifies an account activation/deactivation control. The admin UI therefore has no status toggle or account-status badge. The edit-area modal shows only the selected manager's area, not the full list of current area assignments. The account removal action remains because the user requested it directly.

The overview's manager count uses all managers with an area assignment, including future assignments. Area choices in create, edit, and assign dialogs exclude areas assigned to another manager. Editing an assignment includes that manager's current area as the selected option, so its start date can be changed without choosing an area again. The create/assign dialogs identify current area holders.

The local database now has no general `users.is_active` column. Every user has one fixed text role and a unique mobile number; staff and owners use OTP. Owner sign-in also requires a driving licence. The admin manager UI has no account-status control; the manager officer roster displays the officer-specific Active/Inactive state. Manager removal permanently deletes the user and assignment rows.

Admin account and assignment actions use system-admin-only API routes. Inline action banners across auth and all role workspaces were removed in favor of the global alert provider. Loading and empty states remain in their page context.

Install dependencies in both repositories, then run `npm run both` from `tars-frontend`. This launches both `nodemon` processes; Next.js still handles frontend source refresh. The backend process restarts on `src` changes, while the frontend process restarts on config or environment changes.

### Areas and assignment scheduling

The administrator sidebar has an **Areas** tab. It lists area name, active/inactive area status, address, and the assigned manager. **Add area** and **Edit** open a form for name, address, and area status. Existing areas have empty addresses from migration 013 and show “Not added yet” until edited. The tab has an empty state. The administrator API owns validation and audit events for area changes.

The **Assign area** modal contains only the manager, available area, and `active_from` date fields; its previous current-assignment list was removed. Manager cards and the Areas tab derive assignment status from the date: future is Scheduled, today or earlier is Active. The overview shows the total assigned managers and how many are scheduled. The latest local browser view showed two assigned managers, one scheduled. Scheduled managers cannot sign in or access manager-scoped records until the date arrives.

Migration 013 removed `area_manager_assignments.active_to`. Migration 016 temporarily replaced `officer_area_assignments.area_id` with `manager_id`; migration 020 restored direct `area_id` ownership. A local browser review on 1 December 2026 confirmed the Areas tab, Add area form, and simplified Assign area modal. `npm run typecheck` and Prettier passed for that earlier update.

### Card and development sign-in update

The Area managers cards now arrange identity and assignment details horizontally, and the Areas cards use the same white-to-teal gradient. At medium desktop widths both views use two columns to keep names readable; three columns begin at the wider `2xl` breakpoint. The live browser review confirmed full manager names and compact cards on both tabs.

Staff and owner sign-in say that the random six-digit development code is shown on screen. The backend verifies an encrypted five-minute challenge token without storing OTP or login-attempt rows. Production start routes return `OTP_UNAVAILABLE` until delivery is integrated. The local browser rejected a wrong code and signed in with the displayed code. No persistent attempt limit or one-time token consumption exists in this development-only flow.

### Manager workflow and role card update

The manager sidebar has Overview, Officers, Challans, Appeals, Area reports, and Activity. Officers combines officer assignment and the assigned-officer roster. **Assign** and **Create** open separate modals; the Assign dropdown lists only officers without a current area assignment. Each roster row groups Edit officer, the available account action, and Remove assignment on the right. Edit opens a prefilled name/mobile/start-date modal. Deactivation and removal require confirmation modals; activating an inactive officer is immediate. Removal keeps the account and historical challans but takes the officer out of the roster. The modal remains open on API failure, and actions show busy and success feedback.

The Assign and Create dialogs require an assignment start date, defaulted to the local current date. Each assigned-officer row shows its start date. A future start date prevents officer sign-in and officer-scoped API access until it arrives. The manager's current area is derived through their assignment, so no officer area ID is submitted. An earlier local browser review changed an officer's date to a future date, observed Scheduled, then restored the original date and observed Active.

The officer roster now shows one status: Scheduled before the assignment start date, then Active or Inactive according to the officer account flag. Scheduled officers are enabled automatically when a future assignment is saved; backend migration 017 aligns older scheduled assignments. The account toggle appears only after the start date. One **Edit officer** button opens a modal containing name, mobile, and assignment start date; saving submits them together. Appeals without uploaded evidence show no evidence block. The Activity page heading says **Recent activity** without a count. On 2 December 2026, the manager browser review confirmed the single badges, combined modal, count-free Activity heading, and a successful combined save of unchanged demo officer values. The development account used for that review had no appeals, so the empty-evidence display was checked from the component condition rather than a populated appeal card.

The Appeals view lists persisted appeal evidence for the manager's area. Selecting a file opens a protected preview dialog using the scoped manager evidence endpoint; supported images, PDFs, and videos render in the dialog, with a download action. Loading, failed preview, and no-evidence states are shown. The demo appeal `APL-DEMO-STAGE-001` has a small PNG evidence item from optional seed 006, and its image was verified in the local browser. Evidence is fetched with the signed-in session; the file URL is revoked when the dialog closes.

The officer Overview, Vehicle lookup, Issue challan, and Issued challans sections each have a heading and description using the admin and manager page-title pattern. All four headings were checked in the browser; the officer layout stayed within a 390px viewport without horizontal overflow.

The Area reports view shows live metrics, violations by type, payment status, and challans by officer for the manager's one assigned area. Its redundant separate **Jurisdiction challans** panel was removed. Status labels are explicitly written in display case rather than transformed from raw API strings.

Manager and officer metric cards use `MetricCard` with one white-to-blue gradient, based on the admin card treatment. The owner dashboard now uses a prominent outstanding-fines panel and compact action lists. Other content cards use light blue gradients. The role workspaces were reviewed at laptop widths, including 1024px, and the manager roster and dialogs at mobile width; the action group wraps to the right when the row is narrow. The admin manager cards remain readable at 1024px and 1366px.

Current fresh-database setup uses `tars-backend/db/pgadmin-setup.sql` for the schema and administrator only. Run `tars-backend/db/master-seed.sql` separately for repeatable development examples. The historical scenario seed files were removed; do not assume demo rows are present in another database.

### Officer workflow updates — 2 December 2026

The officer document tab is now **Vehicle details**. Its registration search is a horizontal search bar on larger screens with the vehicle record below it; controls stack on smaller screens. The issue challan section uses its own vehicle search and compact context without repeating the full vehicle record.

Violation selection filters by name, code, and description; selections remain selected when the search changes. Location, observations, and evidence inputs retain their existing behavior. The Issue review card is compact, green, content-height, and sticky at the desktop `xl` breakpoint; it flows normally on smaller screens. Evidence filenames open a native dialog for image/PDF preview, with a Close preview button and Escape support; object URLs are revoked on cleanup.

Issued challans use a rounded table with a light blue-green header, row separation, and hover states. `IssuedRecords` applies combined client-side filters to the officer's loaded records: vehicle/challan number search ignores spaces, hyphens, and case; inclusive Issued from/Issued through dates use Asia/Kolkata; payment status offers Paid, Unpaid, Awaiting Confirmation, or all. A record count, Clear filters, and no-match state are included.

Below the verification/issue actions in the vehicle record, **See violation history** fetches `GET /api/officer/vehicles/:id/history` only when opened. `VehicleHistory` shows individual violations with name/code/description, date/time in Asia/Kolkata, location, challan number, fine snapshot, and payment status. History includes other officers' records and areas for that vehicle. Loading, error/retry, empty, and hide states are present. The history component is keyed by vehicle ID to reset when a different vehicle is loaded.

## Validation performed

### Earlier frontend validation

```text
cd tars-frontend && npm run typecheck
cd tars-frontend && npm run build
cd tars-frontend && npx prettier --check src/features/admin/admin-console.tsx src/features/manager/manager-workspace.tsx src/features/officer/officer-workspace.tsx src/features/owner/owner-workspace.tsx
```

Result: typecheck, production build, and Prettier check passed for the recent workspace changes. The manager overview and owner My Vehicles, Dashboard, and My Appeals pages were inspected in the browser. The manager title, bottom account/logout stack, absence or presence of the vehicle selector, and centered appeal status badge were observed. There is no browser or standard DOM component test framework configured; the later officer regression tests use Node's test runner with a mocked React hook harness. Do not run `npm run build` against the same `.next` directory while `next dev` is running: this disrupted the local development page during verification. The dev server was restarted and the page loaded again.

### Latest manager and card validation

On 1 December 2026, `npm run typecheck`, Prettier, and `git diff --check` passed after the blue-only card update. A local browser review opened the manager's Assign, Create, Edit details, Deactivate, and Remove assignment dialogs without submitting account changes. It confirmed the unassigned-only choices and the scoped report figures. The manager roster was inspected at 1024px and 375px; the officer and owner dashboards were inspected with the shared gradient card, including the final blue-only variant. The backend's existing suite passed 34 tests with one optional test skipped after the officer account and report changes. No new test code was added. A production build was not rerun during this latest work because the development server was active.

On 2 December 2026, `npm run typecheck`, `npm run build`, Prettier, and `git diff --check` passed after the assignment-date, evidence preview, and officer-heading changes. The production build ran after stopping the development server. The local browser verified the manager Assign/Create/Edit assignment dialogs, future Scheduled and restored Active states, the demo appeal image preview, all four officer page headings, and no horizontal overflow at 390px. The backend's existing suite passed 34 tests with one optional integration test skipped. No new test code was added.

### Latest officer validation

The latest implementation run on 2 December 2026 executed:

```text
cd tars-frontend
node --test tests/officer-workspace.test.cjs
npm run typecheck
npm run format:check
```

All six officer regression tests passed, covering inline vehicle lookup, violation selection persistence, evidence preview activation, combined search/date/payment filters and clearing them, history loading, and history error/empty states. TypeScript passed. Modified frontend files were formatted with Prettier, and `git diff --check` passed. The project-wide format check still reports 16 existing unrelated files; these were left untouched. No production build was run for the latest officer changes while the development server was active.

The authenticated visual review remains unfinished. The local page loaded and redirected to staff sign-in, but demo sign-in failed. Starting the API confirmed it could not connect to PostgreSQL. The temporary API process started for this check was stopped. Earlier successful browser reviews above predate these latest officer changes. Restore the local database connection, then review issued-record filters, stacked document lookup/history, inline issue workflow, evidence dialogs, and desktop/mobile layouts in the actual UI. The new history endpoint has mocked automated coverage, not a successful live PostgreSQL/browser check in this session.

## Unfinished work and cautions

1. No browser-level suite is present. The existing officer VM harness in `tests/officer-workspace.test.cjs` references the removed workspace file and needs an authorized update. No test code was changed in this routing/health session.

2. Owner OTP delivery remains simulated. Coordinate with the backend before production use.

3. On 1 December 2026, the staff mobile and OTP flow completed in the local browser, opened the administrator workspace, and displayed the manager list with mobile numbers. The edit-area dialog now includes the selected manager's current area alongside unassigned areas and offers Remove assignment. The production build and typecheck passed before the earlier browser review.

4. Preserve user changes. Do not use destructive Git commands without explicit approval.

### Owner signup and officer vehicle details — 2 December 2026

Owner signup at `/owner/sign-in` now asks for vehicle owner name, mobile number, and a unique driving licence number. The backend retains the name through OTP verification and stores it with the owner. The licence number remains shared across the owner's linked vehicles.

On the officer **Vehicle details** page, **See unpaid challans** appears beside **See violation history** in the vehicle record rather than in the search bar. The unpaid list expands below the record actions. Each uploaded document's verification control uses its uploaded document ID. An existing **Not Available** status now selects **Not Available** in the outcome control, and an existing officer note is prefilled. Saving reloads the vehicle record so the current status appears. The backend keeps one current verification per uploaded document; see the backend handover for migration 019 and archival of old rows.

For this change, `npm run typecheck` and the final `npm run build` passed. The six existing officer component tests passed after updating their expectations for the Vehicle details label and the compact issue section; the user explicitly approved test changes. An authenticated local browser session on isolated ports 3002/4001 displayed the vehicle and its uploaded documents. At the default 780px viewport, the unpaid and history buttons initially split across rows; grouping them kept them side by side on a shared row. The same two buttons also stayed side by side at 390px. The browser session did not submit a verification, so the saved Not Available state was checked from the component and repository logic rather than by changing the demo record.

### Direct ownership and owner UI — 3 December 2026

The owner dashboard now leads with total outstanding fines and a **Review challans** action, with linked vehicle and unread notification shortcuts beside it. Recent challans and vehicle document shortcuts are compact lists below. My Appeals now places the full-width form above a full-width **Submitted appeals** list. Owner status pills use green for paid/approved/active, red for unpaid/rejected, blue for under review, amber for submitted, and gray for inactive/withdrawn. Payment history reads the simplified payment record and shows challan number, payment date, amount, and Paid. The owner sign-in form starts with empty mobile and driving licence fields. The preexisting user edit that labeled the vehicle link **View documents** was preserved.

Officers open an uploaded document in `src/features/officer/officer-document-preview.tsx`; the modal fetches the scoped file, shows an image or PDF, and offers Download inside the preview. It includes loading/error states, an accessible title, and object URL cleanup. The officer vehicle page uses this preview button.

The frontend build and TypeScript check passed. All six `tests/officer-workspace.test.cjs` tests passed; the user explicitly authorized updating tests. Modified files passed Prettier, and `git diff --check` passed. A browser review against an isolated production build and API displayed empty owner sign-in fields, the new dashboard, stacked full-width appeals, correctly colored pills, the payment history, and the officer document modal with Preview then Download. At 390px, the dashboard and appeals layout stayed within the viewport without horizontal page overflow. The existing development server at port 3000 had a stale Next.js module overlay; isolated review caches were removed after review. Do not build into `.next` while `next dev` is running.

### Current and scheduled violation fines - 4 December 2026

The administrator's Violation types table now shows the current fine and its effective date together, plus a Scheduled changes column listing each pending amount and date. Empty pending lists say No scheduled changes. Pending changes do not replace the current amount or make an active violation Scheduled. The existing edit form uses today's date for immediate changes and future dates to schedule; its help text explains that issued challan amounts stay unchanged.

The API exposes `scheduledChanges` alongside current `amount`, `effectiveFrom` and `fineStatus`. Backend migration 002 is required for the new API; see the backend handover for upgrade steps. Authenticated review used a disposable PostgreSQL database and isolated ports 3003/4003. Desktop (1366px) and mobile (390px) were inspected; the table retains its local horizontal scroll at narrow widths and the page does not overflow. TypeScript and modified-file formatting pass. The project-wide formatting check reports 22 unrelated existing files, left untouched.

### Scheduled fine cancellation and conditional appeal notes - 4 December 2026

The violation edit dialog lists pending amount/date changes with Cancel, Confirm and Keep change controls (the first two labels were shortened by the user after the initial browser review). Cancellation uses the administrator DELETE endpoint, displays busy/error feedback, removes the entry from the dialog and reloads the catalogue. The form scrolls within the dialog on small viewports. Cancelling a pending change preserves the current amount.

Manager appeal status controls now have visible labels. Decision note is optional for Under Review and Approved; selecting Rejected changes the label to Rejection reason (required) and sets the five-character minimum. The user subsequently removed the explanatory help. The dangling description reference left by that edit has now been removed; see the accessibility fix below. Trimmed whitespace-only/short rejection reasons are also blocked before submission. Save controls show a busy state. Owner appeal-history note typing now allows null, matching the existing conditional rendering.

Authenticated checks used an isolated frontend/API and disposable PostgreSQL database, verifying successful cancellation, note-free status saving, rejection validation and successful reason saving. Desktop and 390px manager layout were inspected without horizontal page overflow. TypeScript and modified-file Prettier checks pass; the project-wide formatting check retains unrelated pre-existing warnings. No new database migration is required for these additions.

### Handover verification and manual-edit review - 4 December 2026

Compared the current repository diffs with the implementation from this conversation. The identified manual edits are the shortened scheduled-change button labels in `admin-console.tsx` and removal of the appeal helper span in `manager-workspace.tsx`. They do not change the cancellation API, current fine preservation, rejected-only note requirement, optional note persistence, or save handlers. The missing accessible-description target was identified in this review and fixed in the subsequent accessibility follow-up; see Latest verified state.

Rerun against the current source: TypeScript and Prettier for `admin-console.tsx`, `manager-workspace.tsx` and `owner-workspace.tsx` passed. The backend standard suite passed 58 tests with two optional database cases skipped. The earlier desktop/mobile browser review predates these manual copy/helper edits; no new browser review or production build was performed for this handover update. Earlier project-wide formatting warnings remain a separate known issue. Only the handover documents were edited during that handover-only review.

### Appeal note accessibility fix - 4 December 2026

Removed the dangling `aria-describedby` from the appeal note input and removed its now-unused `appealId` prop. The wrapping visible label remains the accessible name. The user's removed helper text stays removed; the optional/rejected-only validation is unchanged. TypeScript passed. An authenticated browser review of the local manager Appeals page confirmed both optional inputs have their visible names, no description reference and no minimum length; the rejection input has its visible name, no description reference, required=true and minLength=5. The rendered page was visually inspected. No appeal decisions were submitted during this review.
