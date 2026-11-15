# TARS Frontend Plan

## 1 Purpose and product boundary

TARS (Traffic Administration and Regulation System) is a role-based traffic enforcement platform. The frontend must make field enforcement fast for officers, operational oversight clear for managers, administration traceable, and vehicle-owner self-service simple on mobile.

The web app is built with Next.js App Router, TypeScript and Tailwind CSS. It consumes the Express API under `/api/v1`; it does not make authorization decisions itself. The API remains the source of truth for session validity, role permissions, area jurisdiction, payments and historical records.

### Roles

| Role                 | Primary frontend goal                       | Main responsibilities                                                                                              |
| -------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| System administrator | Configure the system safely                 | Manage violation catalogue and fine schedules; provision area managers; assign areas; review audit activity.       |
| Area manager         | Operate a geographical area                 | Create officer accounts; manage officer-to-area assignments; monitor reports; review appeals and complaints.       |
| Police officer       | Complete enforcement work quickly           | Look up vehicles, verify documents, issue challans, upload evidence, search records and view violation history.    |
| Vehicle owner        | Resolve personal vehicle matters on a phone | Verify identity, access linked vehicles, view/pay challans, track payments, submit appeals and read notifications. |

## 2 Route map and access model

Use route groups to separate public owner access from authenticated operational portals. A server-side route guard reads the authenticated session and redirects unauthenticated users to the appropriate entry route. A second guard validates that the active role may enter the route; area scope is enforced by API responses and reflected in the interface.

| Route                             | Access                           | Purpose                                                                                                            |
| --------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `/`                               | Public                           | Product landing page and entry-point selector; retain the current TARS shell as its foundation.                    |
| `/owner/sign-in`                  | Public                           | Mobile number, licence number and at least one vehicle-registration input. Never identify which detail is invalid. |
| `/owner/verify-otp`               | Owner verification in progress   | OTP entry, expiry timer, resend control and attempt feedback.                                                      |
| `/owner/vehicles`                 | Verified vehicle owner           | Linked-vehicle switcher and owner overview.                                                                        |
| `/owner/vehicles/[vehicleId]`     | Verified linked owner            | Vehicle-specific challans, history and documents summary.                                                          |
| `/owner/challans/[challanId]`     | Verified linked owner            | Challan details, evidence preview where permitted, amount, payment state and actions.                              |
| `/owner/challans/[challanId]/pay` | Verified linked owner            | Payment-intent review and redirect/return handling.                                                                |
| `/owner/payments/[paymentId]`     | Verified linked owner            | Payment result and current gateway confirmation state.                                                             |
| `/owner/appeals/new?challanId=`   | Verified linked owner            | Appeal reason and supporting-evidence upload.                                                                      |
| `/owner/appeals/[appealId]`       | Verified linked owner            | Appeal timeline, reviewer decision and status changes.                                                             |
| `/owner/notifications`            | Verified linked owner            | Notification delivery and event history.                                                                           |
| `/staff/sign-in`                  | Public                           | Username/email and password login for staff roles.                                                                 |
| `/admin`                          | System administrator             | Administration overview.                                                                                           |
| `/admin/violations`               | System administrator             | Violation types and dated fine schedules.                                                                          |
| `/admin/area-managers`            | System administrator             | Area-manager provisioning and assignment.                                                                          |
| `/admin/areas`                    | System administrator             | Area configuration and manager mapping.                                                                            |
| `/admin/audit`                    | System administrator             | Filterable audit trail.                                                                                            |
| `/manager`                        | Area manager                     | Area operational overview.                                                                                         |
| `/manager/officers`               | Area manager                     | Officer creation and area assignment.                                                                              |
| `/manager/reports`                | Area manager                     | Area-scoped challan, collection and enforcement reports.                                                           |
| `/manager/appeals`                | Area manager                     | Appeal/complaint queue and detail review.                                                                          |
| `/officer`                        | Police officer                   | Field-work home showing current area and recent work.                                                              |
| `/officer/vehicles/search`        | Police officer                   | Registration-based vehicle search.                                                                                 |
| `/officer/vehicles/[vehicleId]`   | Police officer in permitted area | Vehicle record, documents and violation history.                                                                   |
| `/officer/challans/new`           | Police officer                   | Guided challan creation flow.                                                                                      |
| `/officer/challans`               | Police officer                   | Search issued challans by number, registration or date.                                                            |
| `/officer/challans/[challanId]`   | Police officer in permitted area | Challan detail, evidence and status.                                                                               |

### Post-login routing

1. Staff login succeeds and the API returns the role plus permitted area context.
2. The app stores session state in secure, HTTP-only cookie-based session handling; it must not persist access tokens in local storage.
3. Redirect by primary role: administrator to `/admin`, area manager to `/manager`, police officer to `/officer`.
4. Owner login validates identity details, then OTP. Success redirects to `/owner/vehicles`; if only one vehicle is linked, select it automatically without hiding the vehicle switcher.
5. On a 401, clear client session state and return to the relevant sign-in screen. On a 403, show a clear permission page without revealing protected data.

## 3 User flows

### Police officer: issue an e-challan

1. Officer opens the dashboard and selects **Search vehicle**.
2. Enters the registration number. Show a purposeful loading state; do not display stale results.
3. On a match, show vehicle identity, linked owner summary only as permitted, document validity and recent violation history.
4. Officer opens **Issue challan**. Prefill vehicle and current area; these remain visible but are not editable if API-controlled.
5. Officer selects one or more violation types. Each selection displays description and the applicable fine calculated by the server.
6. Officer adds location, observation date/time and concise notes. Validate required inputs before the review stage.
7. Officer uploads photos/videos where available. Show file type, size, upload progress, retry and remove options. Do not submit the challan until required uploads finish.
8. Review displays registration number, violations, fine total, location, evidence count and the consequence of issuing.
9. Officer confirms. Disable duplicate submission, show success with generated challan number, and offer **View challan**, **Record another**, and **Return to vehicle**.
10. If submission fails, preserve form data and show an actionable retry message. The API's idempotency response decides whether a challan already exists.

### Police officer: check issued challans

1. Officer opens **Issued challans** and searches by challan number, registration number or date range.
2. Results render as a paginated table on desktop and stacked record cards on mobile.
3. Status, violation, fine amount, payment state, date and area are visible at a glance.
4. Opening a row presents details, evidence, payment state and the related vehicle history while respecting area permissions.

### Area manager: staff and appeals

1. Manager lands on an area-specific overview with key figures and items requiring attention.
2. In **Officers**, manager creates an officer account, chooses an available area within their jurisdiction and confirms the assignment.
3. Assignment changes show active area, effective date and a concise audit notice.
4. In **Appeals**, manager filters pending and in-review cases, opens supporting challan information and evidence, then records a decision/status with an explanatory note.
5. A status change updates the timeline and triggers owner notification through the API.

### System administrator: rules and jurisdictions

1. Administrator manages violation types using a searchable table and create/edit/deactivate dialog.
2. Fine schedules are edited as dated rules, never as an overwrite of historical challans.
3. Administrator provisions area managers and assigns areas. The confirmation view explains that the assignment changes access immediately.
4. Audit log filters by actor, action, resource type and time range; sensitive fields are masked where not required.

### Vehicle owner: secure access and self service

1. Owner enters mobile number, driving-licence number and a linked vehicle registration number.
2. The app submits all details together. Any mismatch produces one generic message, not field-by-field disclosure.
3. Owner receives an OTP; the verify screen shows expiry, limited resend availability and remaining-attempt feedback without exposing secrets.
4. On success, the owner chooses or confirms a linked vehicle.
5. Vehicle overview separates outstanding challans from history and makes the next meaningful action prominent.
6. Challan detail explains the violation, issued date/location, evidence availability, fine amount and payment state.
7. **Pay now** sends a payment-intent request, shows amount and reference before redirect, then returns to a payment result screen that may be paid, failed, pending or awaiting confirmation.
8. Owner can submit an appeal only from a relevant challan. The appeal form requires a reason, allows evidence and confirms a trackable reference number after success.

## 4 Screen specifications

### Shared operational portal layout

- Desktop: fixed left sidebar, top bar with active area and profile menu, responsive main content region.
- Tablet/mobile: collapsible navigation drawer; preserve the current page title and highest-priority action above the fold.
- Each staff page displays area context where it affects the data. Avoid a global area switcher for police officers unless the API explicitly allows multiple active assignments.
- Use page header, context text, primary action, filters, data area and secondary detail panel in a consistent order.

### Owner layout

- Mobile-first top bar with TARS wordmark, vehicle switcher and notification access.
- Bottom navigation: Overview, Challans, History, Notifications. Use an obvious primary button for payment or appeal only when applicable.
- Keep cards readable on narrow screens; use full-width controls and large touch targets.

### Required states on every data screen

| State                       | UI behaviour                                                                                                              |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Loading                     | Use skeletons matching the final card/table layout. Do not use blank pages or indefinite spinners.                        |
| Empty                       | Explain why the list is empty and provide the relevant next action or filter reset.                                       |
| Error                       | Plain-language error summary, optional detail suitable for the user, retry action and preserved filters/forms where safe. |
| Permission denied           | Explain that the item is outside the user’s access; do not render identifiers or metadata from the protected resource.    |
| Offline/interrupted request | Preserve unsent field data locally only for the active session; tell the user that server confirmation is still required. |
| Success                     | Confirm the completed action, show its reference number or new status, and expose the next likely action.                 |

## 5 Component and feature architecture

Use small, feature-owned modules. Page files coordinate server data and layout; reusable visual and interaction units live outside the route files.

```text
src/
  app/
    (public)/
    (owner)/owner/
    (staff)/admin/
    (staff)/manager/
    (staff)/officer/
    api/                         # optional Next route handlers only for BFF/session needs
  components/
    ui/                          # Button, Input, Select, Dialog, Sheet, Toast
    data-display/                # DataTable, StatusBadge, MetricCard, Timeline, EmptyState
    forms/                       # FormField, DateRangePicker, FileUpload, MoneyField
    layout/                      # StaffShell, OwnerShell, Sidebar, PageHeader
  features/
    auth/
    owner-access/
    vehicles/
    documents/
    challans/
    evidence/
    payments/
    appeals/
    notifications/
    violations/
    areas/
    users/
    reports/
    audit/
  lib/
    api/                         # generated client, fetch wrapper and API error mapping
    auth/                        # session helpers and route guards
    format/                      # currency, dates, registration formatting
    constants/
  types/
```

### Reusable components

| Component         | Required behaviour                                                                                                                                                     |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DataTable`       | Server pagination, column sorting, filter slots, row navigation, responsive card fallback and empty/error state hooks.                                                 |
| `StatusBadge`     | Label plus color; valid values include pending, paid, failed, awaiting confirmation, in review, resolved, active and inactive. Never communicate state by color alone. |
| `FileUpload`      | Configurable accepted types/size, progress, retry/remove, accessible drop zone and thumbnail/metadata preview.                                                         |
| `VehicleSwitcher` | Displays only verified linked vehicles; clearly shows active registration and makes switches explicit.                                                                 |
| `ChallanSummary`  | Reusable reference number, registration, violations, amount, status and action slot for list and detail contexts.                                                      |
| `AuditTimeline`   | Chronological status/action entries with actor, timestamp and safe metadata.                                                                                           |
| `ConfirmDialog`   | Used for challan issue, status decision, account deactivation and similar consequential actions.                                                                       |
| `ApiErrorNotice`  | Converts API error codes into stable user messages while optionally retaining a request ID for support/debugging.                                                      |

## 6 Data, API and client rules

- Generate TypeScript types/client methods from the backend OpenAPI specification rather than hand-writing duplicate API shapes.
- Keep API calls inside each feature’s `api.ts`/query layer. Pages and low-level UI components must not call `fetch` directly.
- Standard success shape: `{ data, meta }`. Standard error shape: `{ error: { code, message, fields? } }`.
- Build a single API wrapper that attaches credentials, parses errors, handles 401/403 consistently and exposes request IDs.
- Use server components for initial read-heavy pages where practical. Use client components only for interactive forms, filters, uploads, tables and payment-return updates.
- Query keys must include relevant area, vehicle, filter and pagination values so switched contexts cannot display stale data.
- Never calculate final fine amounts, payment truth or permission outcomes in the browser. Present values returned by the API.

## 7 Visual and accessibility direction

### Design system

- Foundation: deep navy surfaces with white/slate text; indigo, cyan and violet gradients appear only as restrained accent treatments.
- Semantic color: green for paid/success, amber for pending/attention, red for failed/overdue or destructive actions. Every semantic color is paired with a text label and icon where helpful.
- Typography: strong page titles, clear section labels, readable body text and compact but legible table metadata. Maintain high contrast.
- Motion: 150-200 ms hover/focus/dialog transitions, skeleton loading and upload progress only. No decorative page transitions or attention-seeking animations.
- Forms: labels always remain visible; error text sits next to the field; keyboard focus is visually distinct; destructive confirmations explain the action.

### Accessibility acceptance criteria

- Full keyboard navigation through sidebar, filters, tables, dialogs and upload controls.
- Dialog focus is trapped and restored to the triggering control on close.
- Inputs have associated labels; status updates use appropriate live regions.
- Color contrast meets WCAG AA for text and interface controls.
- Data tables have meaningful column headers and a mobile alternative rather than horizontal overflow as the only option.
- Dates, currency and time are formatted consistently for India; raw ISO values are not user-facing.

## 8 Implementation order

1. **Foundation**: Install the shared UI primitives, design tokens, route groups, API client wrapper, authenticated shells and base loading/error/empty components.
2. **Access**: Build staff sign-in, owner identity entry, OTP verification, route guards and mock session states for all roles.
3. **Officer workflow**: Vehicle search/detail, document verification, violation selection, evidence upload and review/issue-challan flow.
4. **Owner workflow**: Vehicle switcher, overview, challan detail, payment state/result, history, appeal submission and notifications.
5. **Manager/admin workflow**: Officer management, area assignment, violation/fine administration, reports, appeals and audit log.
6. **Hardening**: Responsive checks, accessibility audit, API error-path tests, role/area denial tests and end-to-end critical journeys.

## 9 Frontend acceptance scenarios

- An officer can issue one challan against a searched vehicle, see the API-issued challan number and cannot submit the same request twice through repeated clicks.
- An officer cannot open a vehicle or challan outside their permitted area.
- An area manager sees only assigned-area reports, officers and appeal records.
- An administrator can create a future-dated fine rule without changing an existing challan amount displayed elsewhere.
- An owner with multiple verified vehicles can switch the active vehicle without signing in again and cannot access a guessed, unlinked vehicle URL.
- Owner sign-in returns a generic mismatch message; the OTP screen expires/resends/locks out according to API state.
- Payment result handles paid, failed, pending and awaiting-confirmation outcomes without claiming success before the API confirms it.
- Appeal submission creates a reference confirmation and status changes appear in the owner timeline.
- At 320 px width, the owner journey remains usable; at desktop width, operational tables remain scannable and filterable.
