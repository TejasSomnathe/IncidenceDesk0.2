# IncidentDesk Pro — Implementation Guide

This guide explains each subsystem in simple language: what it does, which files implement it, how data flows and why it was built this way. It is written so that every part can be explained in an interview.

---

## 1. Request lifecycle in the backend

**What it does:** Every API request follows the same path.

**Files:** `src/app.js`, `src/routes/*`, `src/controllers/*`, `src/services/*`, `src/models/*`, `src/middleware/*`.

**Data flow:**

1. `app.js` applies Helmet, CORS, JSON body parsing (100 KB limit) and request logging.
2. The request matches a route in `src/routes/`.
3. Route middleware runs: `protect` checks the JWT and loads the user; `authorize('admin')` checks the role.
4. The controller reads the request and calls a service function.
5. The service applies business rules, uses Mongoose models and returns a result.
6. The controller sends `{ data: ... }`.
7. If anything throws, `asyncHandler` forwards the error to `errorMiddleware`, which sends `{ error: { message } }` with the right HTTP status.

**Why:** Controllers stay short. Business rules live in one place per feature. Both the UI and the tests call the same rules.

---

## 2. Authentication

**What it does:** Registers Engineers, logs users in, verifies tokens.

**Files:** `src/services/authService.js`, `src/controllers/authController.js`, `src/routes/authRoutes.js`, `src/utils/token.js`, `src/middleware/authMiddleware.js`, `src/models/User.js`.

**How it works:**

- Registration validates name, email and password, hashes the password with bcryptjs and always stores `role: "engineer"`. The role from the request body is never read.
- Login compares the password with the stored hash. The hash field is `select: false`, so it is not loaded by normal queries. The `toJSON` transform also removes `passwordHash` from every response.
- `signToken` puts the user id in `sub` and signs with `JWT_SECRET`. The role in the token is informational only.
- `protect` verifies the token, loads the user by id from the database and sets `req.user`. That means a role change in the database takes effect immediately.
- Failed logins return the same message for unknown email and wrong password, so the API does not reveal which emails exist.

**Why:** Passwords are never stored in plain text. Authorization always uses fresh database data.

---

## 3. Roles and permissions

**What it does:** Controls who can do what.

**Files:** `src/middleware/roleMiddleware.js`, `src/services/incidentService.js`, `src/services/serviceService.js`, and on the frontend `src/utils/permissions.js`.

| Operation | Admin | Engineer |
|---|---|---|
| View incidents and details | Yes | Yes |
| Create incident | Yes (+ optional assignee) | Yes (no assignee) |
| Assign incident | Yes | No (403) |
| Change severity | Yes | No (403) |
| `Open → Investigating`, `Investigating → Resolved` | Yes | Only on own assigned incidents |
| `Resolved → Closed` | Yes | No (403) |
| `Resolved → Investigating` (reopen) | Yes, with note | No (403) |
| Add notes to non-closed incident | Yes | Yes, including others' incidents |
| Manage services / list engineers | Yes | No (403) |
| Dashboard summary | Yes | Yes |

**Two layers:** route middleware blocks whole endpoints (assign, severity, services, users). The incident status engine checks ownership and role inside the service, because the same endpoint serves several allowed transitions.

**Why:** The backend is the security boundary. The frontend helper `permissions.js` only hides or disables controls. Hiding a button is not security.

---

## 4. Services

**What it does:** Maintains the catalog of services that incidents belong to.

**Files:** `src/models/Service.js`, `src/services/serviceService.js`, `src/controllers/serviceController.js`, `src/routes/serviceRoutes.js`, frontend `src/pages/Services.jsx`.

**How it works:**

- `nameKey` is the service name trimmed, lowercased and with repeated spaces collapsed. It has a unique index, so "Payment Gateway" and "payment  gateway" are treated as the same name. The duplicate check in the service returns a clear 409 message before MongoDB is asked to insert.
- `updateService` reads only `name`, `description` and `isActive` from the input. Other fields in the request body are ignored.
- Inactive services are hidden from regular listing. Admins can request `?includeInactive=true`. Inactive services cannot be used for a **new** incident, but incidents that already reference them keep working because the incident stores the service's `_id`, not a copy of its data.

**Why:** Normalization guarantees case-insensitive uniqueness. Deactivation hides a service from new work without breaking history.

---

## 5. Incident creation

**What it does:** Creates an incident with server-owned fields.

**Files:** `src/services/incidentService.js` (`createIncident`), `src/controllers/incidentController.js`, `src/models/Incident.js`, frontend `src/pages/CreateIncident.jsx`, `src/components/incidents/IncidentForm.jsx`.

**Flow:**

1. Validate `title`, `description`, `severity`, and that `service` is a valid id.
2. Load the service. Return 404 if missing, 400 if inactive.
3. If `assigneeId` is supplied: reject with 403 for Engineers; for Admins, load the user, require the Engineer role, return 404 or 400 otherwise.
4. Build the incident: `status: "Open"`, `reportedBy: actor._id`, `createdAt: now`, `dueAt: calculateDueAt(now, severity)`, initial `INCIDENT_CREATED` timeline entry, and an `INCIDENT_ASSIGNED` entry when an Admin assigned it at creation.
5. Save and return the populated detail.

Fields such as `status`, `reportedBy`, `dueAt`, `resolvedAt` and `timeline` in the request body are never read by the controller.

**Why:** Clients cannot choose their own deadlines or forge timeline history.

---

## 6. SLA engine and overdue detection

**What it does:** Calculates deadlines and decides if an incident is overdue.

**Files:** `src/utils/sla.js`, `src/models/Incident.js` (virtual), `src/services/dashboardService.js`, frontend `src/components/incidents/SLABadge.jsx`, `src/utils/formatDate.js`.

**Functions:**

- `calculateDueAt(createdAt, severity)` returns `createdAt + hours`, where hours is 4, 24 or 72. It uses epoch milliseconds, so time zones do not affect the result.
- `isOverdue(incident, now)` returns `true` when `dueAt < now` and the status is not `Resolved` or `Closed`.
- `overdueFilter(now)` is the MongoDB version: `{ dueAt: { $lt: now }, status: { $nin: ['Resolved', 'Closed'] } }`.

The incident model defines a virtual getter `isOverdue` that calls the helper, and includes it in JSON output. Overdue is never stored in a field, so it can never become stale.

When an Admin changes severity, `changeSeverity` sets `dueAt = calculateDueAt(incident.createdAt, newSeverity)` using the untouched original `createdAt`.

**Why:** One source of truth for the deadline math and for overdue checks, shared by the API, the dashboard and the tests.

---

## 7. Status transition engine

**What it does:** Controls every status change.

**Files:** `src/services/incidentService.js` (`changeStatus`, `ALLOWED_TRANSITIONS`), tests in `tests/permissions.test.js`, frontend `src/components/incidents/IncidentActions.jsx`.

**Checks in order:**

1. Incident exists (404) and is not Closed (409).
2. Target status is a valid enum value (400) and is not the current status (400).
3. If the target is `Closed` and the actor is not Admin → 403.
4. If this is a reopen (`Resolved → Investigating`) and the actor is not Admin → 403.
5. Transition must be in `ALLOWED_TRANSITIONS`: `Open → [Investigating]`, `Investigating → [Resolved]`, `Resolved → [Closed, Investigating]`, `Closed → []`. Otherwise 400.
6. For Engineers, the incident must be assigned to them → otherwise 403.
7. `Open → Investigating` requires an assignee → otherwise 400.
8. Reopen requires a non-empty note → otherwise 400.

**State changes:**

- Resolve: sets `resolvedAt = now`, appends `STATUS_CHANGED`.
- Close: keeps the existing `resolvedAt`, appends `STATUS_CHANGED`.
- Reopen: sets status to `Investigating`, sets `resolvedAt = null`, appends `INCIDENT_REOPENED` with the note.
- Other transitions: append `STATUS_CHANGED` with a description like `Status changed from Open to Investigating`.

**Why:** Keeping all checks in one ordered list makes the rules easy to test and impossible to bypass from the frontend.

---

## 8. Timeline, notes and concurrency

**What it does:** Keeps an append-only history and prevents lost updates.

**Files:** `src/models/Incident.js` (`timelineSchema`), `incidentService.js` (`addNote`, `saveIncident`), `tests/incidents.test.js`.

- Timeline entries store `action`, `note`, `by` and `at`. The actor comes from `req.user`, and the timestamp comes from the server clock.
- Notes are only appended with `incident.timeline.push(...)`. There is no endpoint to update or delete entries. `addNote` rejects closed incidents and notes shorter than 1 or longer than 2000 characters.
- When returned, timeline users are populated with `name`, `email` and `role` only.

**Optimistic concurrency:**

- The schema enables `optimisticConcurrency: true`.
- Mongoose keeps the loaded `__v` value. On `save()`, it updates only when `_id` and `__v` both match, and increments `__v`.
- If another request saved first, the version no longer matches, and Mongoose throws `VersionError`.
- `saveIncident()` catches this and throws an `AppError` with status 409: "Incident was changed by another request. Reload the incident and try again."
- Test `Optimistic concurrency` in `tests/incidents.test.js` proves this with two copies of the same document.

**Why:** Append-only history is trustworthy for an audit trail. Optimistic concurrency is simple, requires no locks and fits a small Node.js service.

---

## 9. Dashboard analytics

**What it does:** Builds the metrics shown on the dashboard.

**Files:** `src/services/dashboardService.js`, `src/controllers/dashboardController.js`, frontend `src/pages/Dashboard.jsx`, `src/components/dashboard/*`.

**Pipelines (all real MongoDB aggregations):**

- Status counts: `$group` by `status`.
- Severity counts: `$group` by `severity` over all incidents.
- Overdue count: `countDocuments(overdueFilter(now))`.
- Average resolution hours: match incidents where `resolvedAt != null`, project `(resolvedAt - createdAt) / 3600000`, then `$group` with `$avg`. If nothing matches, `$avg` is `null`; the service returns `null` rather than `NaN`.
- Recent incidents: latest 5 by `createdAt`, populated.
- Active count = Open + Investigating.

The dashboard page also builds "Latest incident activity" from the timelines of the recent incidents. The frontend fetches those incidents' details and sorts the entries by time, newest first.

**Why:** The dashboard must reflect the database. Aggregation keeps the calculations on the server and uses the indexes on `status`, `severity` and `dueAt`.

---

## 10. Frontend structure

**What it does:** Provides the React user interface.

**Files:** `client/src/**`.

- **API layer (`src/api/`):** one module per resource. `axios.js` creates the Axios instance, attaches the Bearer token from `localStorage` and clears the session on a 401 from an authenticated request. It also exposes `getErrorMessage` for readable error text.
- **Auth state (`src/context/AuthContext.jsx`, `src/hooks/useAuth.js`):** stores the user and token, restores the session with `GET /api/auth/me`, and offers `login`, `register` and `logout`.
- **Route guards (`src/components/layout/`):** `ProtectedRoute` sends unauthenticated users to `/login` and remembers the original path. `AdminRoute` sends Engineers to `/dashboard` with an access-denied notice.
- **Layout (`AppLayout`, `Sidebar`, `Header`):** shared shell with navigation, user chip, role indicator and logout. On small screens the sidebar becomes a slide-in menu.
- **Incident list (`src/pages/IncidentList.jsx`):** filters, sorting, pagination and search live in the URL query string. The URL is the single source of truth, so browser back keeps the filters. The server does the pagination; the browser never downloads all incidents.
- **Incident details (`src/pages/IncidentDetails.jsx`):** shows incident information, SLA panel, timeline and `IncidentActions`. Actions call the API, replace the incident with the server response and display success or error messages. Close uses a confirmation dialog; reopen uses a note dialog.
- **Permissions (`src/utils/permissions.js`):** decides which controls are visible or enabled. The backend rules remain the real enforcement.
- **Formatting (`src/utils/formatDate.js`):** one place for date, duration, SLA text and short incident ids.
- **Styles (`src/styles/`):** `variables.css` holds colors, spacing and radii; the other files hold global rules, layout, shared components and page-specific rules.

**Why:** Small focused components, no global state library, no UI framework, and no duplicated permission or formatting logic.

---

## 11. Tests

**Files:** `server/tests/setup.js`, `helpers.js` and six test files.

- `setup.js` starts one in-memory MongoDB for the whole run, connects Mongoose and clears every collection after each test.
- `helpers.js` creates users directly in the database (admins have no public endpoint), logs in through the real API to obtain tokens, and builds incidents with controlled timestamps for SLA and overdue tests.
- API tests use Supertest against the exported Express app. No real server port and no production database are needed.

Run with `npm test -- --runInBand` inside `server/`.
