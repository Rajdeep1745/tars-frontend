# TARS Frontend Handover

Reorganized on 30 November 2026 from the 18 November 2026 handover; later changes are noted explicitly. Backend details are in `../tars-backend/HANDOVER.md`. Keep credentials, tokens, and other secrets out of source control. Preserve the existing staged changes in both repositories.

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

- `src/features/auth/staff-sign-in.tsx` — staff mobile and OTP form.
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

## Alerts

`src/components/alert-provider.tsx` provides `useAlert().showAlert(type, message)` to all routes from the root layout. Types are `danger`, `success`, and `info`; each alert enters from the right, remains for three seconds, then exits right. Action feedback in auth and the role workspaces uses this provider. Keep field validation and retry controls near the related form or content.

## Admin manager and overview updates

The admin overview groups active, scheduled, and deactivated violation counts in one catalogue panel, shows managers with open area assignments separately, and keeps recent audit activity below. It uses `/admin/overview`.

Removing a manager through the admin UI permanently deletes the user and their area and officer assignment rows. Audit events remain. Editing a manager's area offers **Remove assignment**, which deletes assignment rows but keeps the account; the manager cannot sign in until reassigned. Failed manager creation or assignment requests keep the modal open.

### Latest administration follow-up

The requirements baseline is `C:\Users\Dell\Desktop\SE lab\Gr07_Assign2.3Final.pdf`. FR-9 covers creating manager credentials and FR-10 covers area assignment; neither specifies an account activation/deactivation control. The admin UI therefore has no status toggle or account-status badge. The edit-area modal shows only the selected manager's area, not the full list of current area assignments. The account removal action remains because the user requested it directly.

The overview's manager count uses all managers with an area assignment, including future assignments. Area choices in create, edit, and assign dialogs exclude areas assigned to another manager, and the create/assign dialogs identify current area holders.

The local database now has no `users.is_active` column. Every user has one fixed text role and a unique mobile number; staff and owners use OTP. Owner sign-in also requires a driving licence. The UI no longer displays account status or officer status. Manager removal permanently deletes the user and assignment rows.

Admin account and assignment actions use system-admin-only API routes. Inline action banners across auth and all role workspaces were removed in favor of the global alert provider. Loading and empty states remain in their page context.

Install dependencies in both repositories, then run `npm run both` from `tars-frontend`. This launches both `nodemon` processes; Next.js still handles frontend source refresh. The backend process restarts on `src` changes, while the frontend process restarts on config or environment changes.

### Areas and assignment scheduling

The administrator sidebar has an **Areas** tab. It lists area name, active/inactive area status, address, and the assigned manager. **Add area** and **Edit** open a form for name, address, and area status. Existing areas have empty addresses from migration 013 and show “Address not added yet” until edited. The tab has an empty state. The administrator API owns validation and audit events for area changes.

The **Assign area** modal contains only the manager, available area, and `active_from` date fields; its previous current-assignment list was removed. Manager cards and the Areas tab derive assignment status from the date: future is Scheduled, today or earlier is Active. The overview shows the total assigned managers and how many are scheduled. The latest local browser view showed two assigned managers, one scheduled. Scheduled managers cannot sign in or access manager-scoped records until the date arrives.

Migration 013 removes only `area_manager_assignments.active_to`; officer assignment history still uses its separate `active_to`. A local browser review on 1 December 2026 confirmed the Areas tab, Add area form, and simplified Assign area modal. `npm run typecheck` and Prettier passed for this update. The backend standard suite passed 34 tests with one optional integration test skipped; the optional setup integration was run separately against a disposable PostgreSQL database and passed both tests.

### Card and development sign-in update

The Area managers cards now arrange identity and assignment details horizontally, and the Areas cards use the same white-to-teal gradient. At medium desktop widths both views use two columns to keep names readable; three columns begin at the wider `2xl` breakpoint. The live browser review confirmed full manager names and compact cards on both tabs.

Staff and owner sign-in now say that the random six-digit development code is shown on screen. The backend verifies an encrypted five-minute challenge token without storing OTP or login-attempt rows, and production start routes report that OTP delivery is unavailable. The local browser rejected a wrong code and signed in with the displayed code. No persistent attempt limit or one-time token consumption exists in this development-only flow.

## Validation performed

### Recent frontend validation

```text
cd tars-frontend && npm run typecheck
cd tars-frontend && npm run build
cd tars-frontend && npx prettier --check src/features/admin/admin-console.tsx src/features/manager/manager-workspace.tsx src/features/officer/officer-workspace.tsx src/features/owner/owner-workspace.tsx
```

Result: typecheck, production build, and Prettier check passed for the recent workspace changes. The manager overview and owner My Vehicles, Dashboard, and My Appeals pages were inspected in the browser. The manager title, bottom account/logout stack, absence or presence of the vehicle selector, and centered appeal status badge were observed. There is no frontend component test framework configured. Do not run `npm run build` against the same `.next` directory while `next dev` is running: this disrupted the local development page during verification. The dev server was restarted and the page loaded again.

## Unfinished work and cautions

1. No browser-level suite is present. Add end-to-end coverage for login, owner OTP, manager appeal decisions, and fixed sidebar behavior when test code is authorized.

2. Owner OTP delivery remains simulated. Coordinate with the backend before production use.

3. On 1 December 2026, the staff mobile and OTP flow completed in the local browser, opened the administrator workspace, and displayed the manager list with mobile numbers. The edit-area dialog displayed only unassigned areas and Remove assignment. The production build and typecheck passed before this browser review.

4. Preserve user changes. Do not use destructive Git commands without explicit approval.
