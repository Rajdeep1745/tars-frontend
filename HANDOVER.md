# TARS Frontend Handover

Updated on 4 December 2026. Backend details are in `../tars-backend/HANDOVER.md`. Keep credentials, tokens, and other secrets out of source control. Preserve user changes in both working trees.

This handover includes chronological history. The 4 December sections and manual-edit review describe the current administrator fine controls and manager appeal form. The 3 December section remains the current owner-screen reference.

## Latest verified state - 4 December 2026

### Tailwind classes colocated with elements

Removed the large `adminShellClass` selector bundle. Administrator sidebar, page, table, audit and dialog utilities now live directly on their JSX elements, including responsive and conditional status/navigation styles. Unused legacy selector rules were removed with the bundle. Static input/button class variables in staff sign-in, owner vehicle/document forms and officer issued-challan filters were also expanded into their elements' `className` attributes. No stylesheet or business logic was changed.

TypeScript and changed-file Prettier checks passed. The project-wide Prettier check reports 12 unrelated existing files. Authenticated browser review inspected staff sign-in, the administrator violation table, Add violation dialog, area cards and mobile audit/sidebar layout at 390px; no horizontal page overflow was observed on the mobile review. No operational form was submitted. No test code was added or changed.

### Officer draft persistence removed

At the user's request, removed `OfficerDraftProvider`. The officer layout now renders its children directly. Vehicle selection, registration, violations, search text, location, observations and evidence now use local state in the workspace hook instance for each route page. Moving to another officer section discards that page's unfinished form. Vehicle details no longer carries a selected vehicle into issuance; its navigation button now says **Issue e-challan**. Earlier draft-retention notes below describe historical behavior and are superseded by this change. TypeScript, changed-file Prettier and Git whitespace checks passed. An authenticated browser check entered a registration and location, navigated to Issued challans and back, and confirmed both inputs were empty; the form was visually reviewed. No challan was submitted. No test code was added or changed.

### Route implementation migration

Screen JSX now lives in the corresponding `src/app/<role>/<section>/page.tsx`, rather than importing a complete role workspace screen. Administrator page panels, officer vehicle details/history and issued-record filtering, and manager appeal decision fields are colocated with their routes. These remain TypeScript pages to preserve the existing project conventions.

Shared workspace hooks, shells, types and reusable UI are in each role's `_components/workspace.tsx`. The four old `src/features` workspace modules were removed. Officer draft state remains in the persistent layout provider; its type import now points to the route-local shared module. Existing URLs, redirects, API requests and business behavior are preserved. No new test code was added, following the user's existing decision. The old officer test harness still requires an authorized update for the moved implementation.

Verification for this migration: TypeScript and the final production build passed. The final build used `.next-route-review` outside the sandbox after Windows EPERM errors; temporary Next.js changes to tsconfig and next-env were restored. Authenticated browser review covered all four role overviews and sidebar sections, officer vehicle lookup and draft retention through back navigation, and owner document-route refresh. Screens were visually inspected without submitting operational changes. The frontend-wide formatting check reports 13 unrelated files; modified route files are formatted. The final helper colocation was checked again with TypeScript after browser review.

- Every sidebar section now has an explicit Next.js App Router `page.tsx`. Admin, manager and officer workspaces receive their section from the route instead of local tab state. Sidebar links expose `aria-current="page"`; overview shortcuts navigate to the corresponding routes.
- Each role root (`/admin`, `/manager`, `/officer`, `/owner`) redirects to its `/overview` route. Owner navigation now calls the former Dashboard **Overview**. Staff OTP verification and owner sign-in/signup responses return the appropriate overview URL; see the backend handover.
- `src/app/officer/layout.tsx` mounts an in-memory `OfficerDraftProvider`, preserving the searched vehicle, registration, selected violations, search text, location, observations and evidence across officer route navigation. Refresh intentionally clears this unsaved draft; leaving the officer layout clears it as well. No draft is stored in browser storage. The owner My Vehicles link stays active on nested document routes.
- Routing verification: TypeScript and the production build passed. Authenticated browser sign-ins for all four roles landed on `/overview`; sidebar navigation, selected-link semantics, refresh/deep links and officer back navigation were checked. Officer vehicle selection and an unsaved violation/location survived navigation to Issued challans and back. Owner nested document navigation and the legacy owner-root redirect were checked. Rendered admin, manager, officer and owner interfaces were inspected; officer/owner were additionally inspected at 390px with no horizontal page overflow. No challan, payment, appeal decision or document update was submitted.
- No test code was added or changed, as requested. The existing backend suite passed 58 tests with two optional database cases skipped. The six existing frontend officer tests fail because their VM harness assumes the old component's positional local state and does not load the new draft provider or supply the route section prop. They need an authorized harness update. The frontend-wide Prettier check reports 18 unrelated existing files; changed source files are formatted.

- Violation types show the current fine/date and a separate list of pending fine changes. The edit dialog supports cancelling each future change with confirmation and busy/error feedback.
- The user's latest manual edit shortens the scheduled-change action to **Cancel** and the confirmation action to **Confirm**. **Keep change** and the separate form-level **Cancel** remain. Preserve these labels.
- The user's latest manual edit removes the appeal-note explanatory helper text. The visible labels still switch between **Decision note (optional)** and **Rejection reason (required)**. Required/minimum-length behavior, trimming, saving feedback, and the server rule remain intact.
- **Accessibility issue resolved:** removed the note input's dangling `aria-describedby` and the now-unused `appealId` prop from `AppealDecisionFields`. The visible wrapping label still names the input. The user's helper-text removal and button labels are preserved; required/minimum-length behavior is unchanged.
- Read-only verification found the configured local database already has the final current/pending fine schema. Do not assume migrations are pending solely from earlier chronological notes. Backend migration files `001` and `002` are still untracked and must be included in the eventual commit.

## Current validation and follow-up

The latest implementation check passed TypeScript and Prettier for the changed component and both handovers. The project-wide frontend formatting check still reports 22 unrelated files. The latest authenticated browser review used the running local application at port 3000, confirmed the note fields have visible accessible names and no dangling description reference, and visually inspected the rendered manager Appeals page. Optional notes remain optional; rejection still requires at least five characters. No appeal decision was submitted during that review.

The earlier cancellation and note-saving flows were exercised on a disposable database; the local application review for the accessibility fix was read-only apart from signing in. No new tests, database changes or production build were needed for the accessibility fix. This handover refresh reread the component and repository status and formatted the documentation; it did not rerun the earlier test suites. Preserve the user's short Cancel/Confirm labels and removed helper text.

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
- `src/features/admin/admin-console.tsx` — violation, fine, manager, area, and audit UI.
- `src/features/manager/manager-workspace.tsx` — manager overview, officer assignment and account controls, scoped appeals/evidence links, and reports.
- `src/components/metric-card.tsx` — shared white-to-blue metric card still used by the manager and officer dashboards; the owner dashboard has its own summary and compact lists.
- `src/features/officer/officer-workspace.tsx` — officer field dashboard, vehicle/document lookup, document verification, e-challan issuance/evidence, and issued-challan payment-status table.
- `src/features/officer/officer-document-preview.tsx` — scoped image/PDF preview and download for officer document review.
- `src/features/owner/owner-workspace.tsx` — owner dashboard, vehicles, challans, payments, evidence-backed appeals, and notifications.
- `src/features/owner/owner-documents.tsx` — document list, upload/update modal, current status, and preview.
- `src/features/owner/owner-add-vehicle.tsx` — vehicle creation dialog with optional documents.

The owner sign-in page intentionally uses the staff sign-in’s two-panel structure with owner-specific right-hand content. Do not restore the old standalone modal/card sign-in without a product decision.

### Sidebar and challan UI

All four role workspaces place the account section at the bottom of the sidebar and a red, full-width logout button beneath it. Admin, owner, manager, and officer desktop sidebars are fixed to the viewport in their workspace components, with hidden sidebar vertical overflow. Main content is offset by `260px` for admin, `lg:ml-[245px]` for manager/officer, and `lg:ml-64` for owner. The decorative **Secure session** pill has been removed from the workspaces. Admin and manager overview screens each have a visible **Overview** page title.

The owner **Selected vehicle** control appears on My Challans and My Appeals. It filters challans and eligible appeal choices; existing appeal history remains visible for all linked vehicles. Dashboard, My Vehicles, Payment History, and Notifications have no selector. Violation History and My Profile were removed from owner navigation. The sidebar owner name comes from `GET /auth/session`. Appeal status badges center their text and do not stretch to the height of the appeal card heading.

`owner-workspace.tsx#Records` renders responsive challan cards with challan number, vehicle, date/time, venue, violation details, amount, status, and payment button. Cards use a two-column grid from the `md` breakpoint. My Challans has vehicle, search, and Paid/Unpaid filters; approved-appeal challans are excluded by the repository. The old `/owner/history` route remains in the project as a legacy route, but it is no longer linked from owner navigation.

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

1. No browser-level suite is present. Officer regression coverage exists in `tests/officer-workspace.test.cjs`, using a mocked hook harness rather than a real browser. Add end-to-end coverage for login, owner OTP, manager appeal decisions, and fixed sidebar behavior.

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
