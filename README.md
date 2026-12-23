# IncidentDesk Pro

IncidentDesk Pro is a full-stack MERN application for incident management, service desk tracking and SLA monitoring. It gives a software engineering team one place to report production incidents, assign owners, follow the incident lifecycle, watch resolution deadlines and understand resolution performance.

**Stack:** MongoDB · Express · React (Vite) · Node.js · JavaScript (no TypeScript)
**Assessment:** Software Developer Intern Technical Assessment — Frigga Cloud

---

## Table of contents

1. [Project overview](#project-overview)
2. [Features](#features)
3. [Technology stack](#technology-stack)
4. [Application architecture](#application-architecture)
5. [Folder structure](#folder-structure)
6. [Installation](#installation)
7. [Environment setup](#environment-setup)
8. [Running the application](#running-the-application)
9. [Admin and sample data setup](#admin-and-sample-data-setup)
10. [API documentation](#api-documentation)
11. [Database schema](#database-schema)
12. [Testing](#testing)
13. [Screenshots](#screenshots)
14. [Deployment](#deployment)
15. [Known limitations](#known-limitations)
16. [Future enhancements](#future-enhancements)
17. [AI development experience](#ai-development-experience)
18. [GitHub submission](#github-submission)

---

## Project overview

### Problem statement

Small software teams often report production failures through chat, email and issue trackers that are not connected. This causes:

- Incidents with no clear owner.
- Missed resolution deadlines because nobody tracks them.
- Poor visibility into what is still open and what is already resolved.
- No reliable history of who did what and when.
- No simple way to see average resolution performance.

### Main objectives

IncidentDesk Pro solves these problems with:

- A real authentication and authorization model with two roles: **Admin** and **Engineer**.
- A service catalog that incidents are reported against.
- An incident lifecycle with explicit, server-enforced transitions.
- A severity-based SLA deadline engine (SEV1 = 4h, SEV2 = 24h, SEV3 = 72h).
- Dynamic overdue detection.
- An append-only activity timeline and internal notes.
- A dashboard with live metrics calculated from MongoDB.
- A polished React dashboard with custom CSS.

---

## Features

| Area | What is implemented |
|---|---|
| **JWT authentication** | Register, login and `GET /api/auth/me`. Passwords hashed with bcryptjs. JWT signed with a secret from the environment. The token is sent as `Authorization: Bearer <token>`. |
| **Role-based authorization** | `admin` and `engineer` roles. The role is always read from the database, never from the token payload or request body. Public registration always creates an Engineer. |
| **Service management** | Admin-only create and update. Case-insensitive unique names. Activate and deactivate. Inactive services cannot be used for new incidents, but existing incidents keep their reference. |
| **Incident creation** | Any authenticated user. Server generates reporter, status (`Open`), creation time, deadline and the first timeline entry. Protected fields in the request are ignored. |
| **Incident assignment** | Admin only. Only Engineer accounts can be assigned. Closed incidents cannot be reassigned. |
| **Status workflow** | `Open → Investigating → Resolved → Closed` and `Resolved → Investigating` (reopen). No other transitions. An incident must be assigned before it can move to Investigating. |
| **SLA deadlines** | `dueAt = createdAt + SLA hours` for the severity. When an Admin changes severity, the deadline is recalculated from the **original** `createdAt`, never from the current time. |
| **Overdue detection** | Calculated dynamically: `dueAt < now` and status is not `Resolved` or `Closed`. It is never stored in the database. |
| **Timeline** | Append-only entries for creation, assignment, severity changes, status changes, reopening and notes. Each entry stores the actor and a server-generated UTC timestamp. |
| **Internal notes** | Any authenticated user can add a note to a non-closed incident. Empty or over-long notes are rejected. |
| **Reopening** | Admin only, requires a non-empty explanation note, clears `resolvedAt` and appends an `INCIDENT_REOPENED` entry. |
| **Closed incidents** | Fully read-only. Any modification returns HTTP 409. |
| **Concurrency protection** | Mongoose optimistic concurrency (`optimisticConcurrency: true`) with the `__v` version key. A stale save fails with `VersionError`, which the API returns as HTTP 409. |
| **Dashboard analytics** | Real MongoDB aggregations: totals, status counts, severity distribution, overdue count, average resolution hours, recent incidents and latest activity. |
| **Search, filters, pagination** | Incident list supports `page`, `limit` (max 100), `status`, `severity`, `service`, `overdue`, `q` (regex-escaped search), `sortBy`, `sortOrder`. |
| **Frontend** | Login, Register, Dashboard, Incident list, Create incident, Incident details, Services (admin) and 404 pages. Loading, empty and error states on every data page. Responsive layout. |

---

## Technology stack

### Backend (`server/`)

| Package | Purpose |
|---|---|
| `express` | HTTP server and routing |
| `mongoose` | MongoDB schemas, indexes, validation and aggregation |
| `dotenv` | Load environment variables from `.env` |
| `cors` | Restrict which browser origins may call the API |
| `helmet` | Security HTTP headers |
| `morgan` | Request logging in development |
| `bcryptjs` | Password hashing |
| `jsonwebtoken` | Sign and verify JWTs |
| `express-rate-limit` | Rate limit on the register and login endpoints |
| `nodemon` (dev) | Auto-restart during development |
| `jest` + `supertest` + `mongodb-memory-server` (dev) | Automated API tests against an in-memory MongoDB |

### Frontend (`client/`)

| Package | Purpose |
|---|---|
| `react`, `react-dom` | UI library |
| `react-router-dom` | Client-side routing and route guards |
| `axios` | HTTP client with request and response interceptors |
| `vite`, `@vitejs/plugin-react` | Dev server and production build |

Custom CSS is used for the entire UI. There are no UI component libraries, icon libraries or chart libraries. Small inline SVG components are used for icons and CSS is used for charts.

---

## Application architecture

```mermaid
flowchart LR
    subgraph Browser["Browser (React + Vite)"]
        Pages["Pages"] --> Context["AuthContext"]
        Pages --> Api["Axios API modules"]
        Context --> Api
        Guards["ProtectedRoute / AdminRoute"] --> Pages
    end

    subgraph Server["Express API"]
        Routes["Routes"] --> MW["protect / authorize"]
        MW --> Controllers["Controllers"]
        Controllers --> Services["Services (business rules)"]
    end

    DB[("MongoDB")]

    Api -- "HTTP /api + Bearer JWT" --> Routes
    Services --> Models["Mongoose models"] --> DB
```

### Backend layers

| Layer | Responsibility |
|---|---|
| **Routes** | Map HTTP method and path to a controller. Attach auth and role middleware. |
| **Controllers** | Read request input, call a service, send the standard response. No business rules here. |
| **Services** | All business rules and database operations: auth, services, incidents, dashboard. |
| **Models** | Mongoose schemas, validation, indexes and the `isOverdue` virtual. |
| **Middleware** | `protect` (JWT check), `authorize` (role check), `notFound`, central `errorHandler`. |
| **Utils** | `AppError`, `asyncHandler`, `sla` helpers, validators, token helpers. |

### Database relationships

- `Incident.service` → `Service._id` (many incidents per service).
- `Incident.reportedBy` → `User._id`.
- `Incident.assignee` → `User._id` (optional).
- `Incident.timeline[].by` → `User._id`.

### Authentication flow

1. The user registers or logs in from the React app.
2. `POST /api/auth/register` always stores `role: "engineer"`.
3. `POST /api/auth/login` checks the bcrypt hash and returns `{ user, token }`.
4. The React `AuthContext` stores the token in `localStorage`. Axios attaches it to every request.
5. On page load, `AuthContext` calls `GET /api/auth/me` to restore the session. An invalid or expired token clears the session and the user returns to `/login`.
6. The `protect` middleware verifies the JWT, then loads the user **from the database** and attaches `req.user`. Role checks always use the stored role.

> **Trade-off:** the JWT is stored in `localStorage` as required by the assessment brief. This is simple and works across tabs, but any XSS bug could read the token. A production system that handles sensitive data should use `HttpOnly`, `Secure`, `SameSite` cookies with a CSRF protection strategy instead.

### Incident workflow

```mermaid
stateDiagram-v2
    [*] --> Open: created (assignee optional)
    Open --> Investigating: assigned engineer starts work
    Investigating --> Resolved: assigned engineer or admin resolves
    Resolved --> Closed: admin closes (resolvedAt kept)
    Resolved --> Investigating: admin reopens with a note (resolvedAt cleared)
    Closed --> [*]
```

Rules enforced on the server in `server/src/services/incidentService.js`:

1. Only the transitions above are allowed.
2. `Open → Investigating` requires an assignee.
3. Engineers can perform `Open → Investigating` and `Investigating → Resolved` only on incidents assigned to them.
4. Engineers cannot close or reopen incidents.
5. Reopening requires Admin plus a non-empty note.
6. Closed incidents reject every change with HTTP 409.

---

## Folder structure

```text
.
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── .env.example
│   └── src/
│       ├── api/            axios.js, authApi.js, incidentApi.js, serviceApi.js, dashboardApi.js, userApi.js
│       ├── components/
│       │   ├── common/     Button, Input, Select, Modal, Loader, ErrorMessage, EmptyState,
│       │   │               StatusBadge, SeverityBadge, ConfirmDialog, Icons
│       │   ├── dashboard/  StatCard, SeverityChart, StatusChart, RecentIncidents
│       │   ├── incidents/  IncidentTable, IncidentFilters, IncidentForm, IncidentTimeline, IncidentActions, SLABadge
│       │   └── layout/     AppLayout, Sidebar, Header, ProtectedRoute, AdminRoute, AuthLayout
│       ├── context/        AuthContext.jsx
│       ├── hooks/          useAuth.js
│       ├── pages/          Login, Register, Dashboard, IncidentList, CreateIncident, IncidentDetails, Services, NotFound
│       ├── styles/         variables.css, global.css, layout.css, components.css, pages.css
│       ├── utils/          constants.js, formatDate.js, permissions.js, validators.js
│       ├── App.jsx
│       └── main.jsx
├── server/
│   ├── package.json
│   ├── .env.example
│   ├── scripts/            seedAdmin.js, seedServices.js
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/    auth, user, service, incident, dashboard
│   │   ├── middleware/     authMiddleware, roleMiddleware, errorMiddleware, notFoundMiddleware
│   │   ├── models/         User.js, Service.js, Incident.js
│   │   ├── routes/         authRoutes, userRoutes, serviceRoutes, incidentRoutes, dashboardRoutes
│   │   ├── services/       authService, serviceService, incidentService, dashboardService
│   │   ├── utils/          AppError, asyncHandler, sla, validators, token
│   │   ├── app.js          Express app (exported for SuperTest)
│   │   └── server.js       Loads env, connects DB, starts the listener
│   └── tests/              setup.js, helpers.js, auth, services, incidents, permissions, dashboard, sla
├── docs/
│   └── IMPLEMENTATION_GUIDE.md
├── screenshots/            real screenshots from the running application
├── AI_USAGE_LOG_TEMPLATE.md
├── .gitignore
└── README.md
```

---

## Installation

Requirements:

- Node.js 18 or newer (tested on Node 24)
- npm 9 or newer
- MongoDB 6 or newer running locally, **or** a MongoDB Atlas connection string

### Windows PowerShell

```powershell
# From the project root
cd server
npm install

cd ..\client
npm install

cd ..
```

### macOS / Linux

```bash
cd server && npm install
cd ../client && npm install
cd ..
```

---

## Environment setup

### Backend: `server/.env`

Copy the template and edit the values:

```powershell
Copy-Item server\.env.example server\.env
```

```bash
cp server/.env.example server/.env
```

| Variable | Meaning |
|---|---|
| `PORT` | API port (default `5000`) |
| `MONGODB_URI` | MongoDB connection string, e.g. `mongodb://127.0.0.1:27017/incidentdesk` |
| `JWT_SECRET` | Long random secret used to sign tokens |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `1d` |
| `ADMIN_NAME` | Name for the seeded Admin account |
| `ADMIN_EMAIL` | Email for the seeded Admin account |
| `ADMIN_PASSWORD` | Password for the seeded Admin account (at least 8 characters) |
| `CLIENT_URL` | Comma-separated list of browser origins allowed by CORS, e.g. `http://localhost:3000` for the Vite dev server |
| `NODE_ENV` | `development` or `production` |
| `BCRYPT_SALT_ROUNDS` | bcrypt cost factor (12 is a good default) |

### Frontend: `client/.env`

```powershell
Copy-Item client\.env.example client\.env
```

| Variable | Meaning |
|---|---|
| `VITE_API_URL` | API base URL. Default `/api` uses the Vite dev proxy. For a deployed frontend, set the full backend URL such as `https://your-api.onrender.com/api`. |

> `.env` files are listed in `.gitignore`. Never commit real secrets.

---

## Running the application

### 1. Start MongoDB

If MongoDB is installed as a service on Windows, it usually starts automatically. To start it manually:

```powershell
mongod --dbpath C:\data\db
```

A local MongoDB or a MongoDB Atlas cluster both work. Put the connection string in `server/.env` as `MONGODB_URI`.

### 2. Seed the Admin and sample services

```powershell
cd server
npm run seed
```

The command runs both seed scripts. Both are idempotent:

- `seedAdmin.js` creates the Admin from `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. If an account with that email already exists, it **does nothing** and never overwrites the password.
- `seedServices.js` creates sample services if they do not exist: Authentication API, Payment Gateway, Notification Service, Customer Dashboard, Order Processing API.

### 3. Start the backend

```powershell
cd server
npm run dev      # nodemon, auto-restart
# or
npm start        # plain Node
```

The API listens on `http://localhost:5000`. Health check: `GET http://localhost:5000/api/health`.

### 4. Start the frontend

```powershell
cd client
npm run dev
```

Open `http://localhost:3000`. The Vite dev server proxies `/api` to `http://127.0.0.1:5000`, so no CORS setup is needed for local development.

Production build:

```powershell
cd client
npm run build
npm run preview
```

> If you run the frontend on a different port (for example `5173`), add that origin to `CLIENT_URL` in `server/.env`.

---

## Admin and sample data setup

1. Fill in `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env`.
2. Run `npm run seed` inside `server/`.
3. Sign in with those credentials.
4. Engineers cannot be created by an Admin. They register themselves on the Register page. Registration always creates an Engineer account.
5. After at least one Engineer registers, the Engineer appears in the assignment dropdown on the incident details page and on the Create Incident form (Admin only).

The seed scripts do **not** create fake incidents or fake dashboard numbers. All dashboard values come from incidents created through the application.

---

## API documentation

All routes are mounted under `/api`.

**Success response**

```json
{ "data": { ... } }
```

**Error response**

```json
{ "error": { "message": "Human-readable message" } }
```

**Status codes:** `200` OK · `201` Created · `400` Invalid input · `401` Authentication required · `403` Permission denied · `404` Not found · `409` Conflict or duplicate · `500` Unexpected error.

### Health

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/api/health` | Public | Returns `{ status, database }`. Returns `503` if MongoDB is not connected. |

### Authentication

| Method | Path | Access | Request body | Description |
|---|---|---|---|---|
| POST | `/api/auth/register` | Public | `name`, `email`, `password` | Creates an **Engineer**. Any `role` field is ignored. `201` on success. Rate limited. |
| POST | `/api/auth/login` | Public | `email`, `password` | Returns `{ user, token }`. Rate limited. |
| GET | `/api/auth/me` | Authenticated | — | Returns the current user. |

### Users

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/api/users` | Admin | Returns Engineer accounts for assignment dropdowns. |

### Services

| Method | Path | Access | Request body | Description |
|---|---|---|---|---|
| GET | `/api/services` | Authenticated | — | Active services. Admins may pass `?includeInactive=true`. |
| POST | `/api/services` | Admin | `name`, `description` | Creates a service. Duplicate normalized names return `409`. |
| PATCH | `/api/services/:id` | Admin | `name`, `description`, `isActive` | Updates allowlisted fields only. |

### Incidents

| Method | Path | Access | Request body / query | Description |
|---|---|---|---|---|
| GET | `/api/incidents` | Authenticated | `page`, `limit` (max 100), `status`, `severity`, `service`, `overdue`, `q`, `sortBy`, `sortOrder` | Paginated list with populated service, reporter and assignee. |
| POST | `/api/incidents` | Authenticated | `title`, `description`, `service`, `severity`, optional `assigneeId` (Admin only) | Creates an incident. Server sets status, reporter, deadline and timeline. |
| GET | `/api/incidents/:id` | Authenticated | — | Full detail with populated timeline users. |
| PATCH | `/api/incidents/:id/assign` | Admin | `assigneeId` | Assigns an Engineer. Rejected on closed incidents. |
| PATCH | `/api/incidents/:id/severity` | Admin | `severity` | Changes severity and recalculates `dueAt` from `createdAt`. |
| PATCH | `/api/incidents/:id/status` | Authenticated (rules apply) | `status`, optional `note` (required for reopening) | Runs the status transition engine. |
| POST | `/api/incidents/:id/notes` | Authenticated | `note` | Appends a note to the timeline. Rejected on closed incidents. |

`GET /api/incidents` response:

```json
{
  "data": {
    "items": [],
    "pagination": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 }
  }
}
```

Allowed `sortBy` fields: `createdAt`, `updatedAt`, `dueAt`, `severity`, `status`, `title`.
Allowed `sortOrder`: `asc`, `desc`.

### Dashboard

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/api/dashboard/summary` | Authenticated | Returns `totalIncidents`, `activeCount`, `openCount`, `investigatingCount`, `resolvedCount`, `closedCount`, `overdueCount`, `bySeverity`, `avgResolutionHours`, `recentIncidents`. |

---

## Database schema

### User

| Field | Type | Notes |
|---|---|---|
| `name` | String | Required, 2–80 characters |
| `email` | String | Required, unique index, lowercase |
| `passwordHash` | String | Required, `select: false`, removed from JSON |
| `role` | String | `admin` or `engineer`, default `engineer` |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

### Service

| Field | Type | Notes |
|---|---|---|
| `name` | String | Required, 2–80 characters |
| `nameKey` | String | Normalized (trimmed, lowercase, single spaces), unique index |
| `description` | String | Optional, max 500 characters |
| `isActive` | Boolean | Default `true` |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

### Incident

| Field | Type | Notes |
|---|---|---|
| `title` | String | Required, 3–140 characters |
| `description` | String | Required, 5–5000 characters |
| `service` | ObjectId → Service | Required |
| `severity` | String | `SEV1`, `SEV2`, `SEV3` |
| `status` | String | `Open`, `Investigating`, `Resolved`, `Closed` (default `Open`) |
| `reportedBy` | ObjectId → User | Required |
| `assignee` | ObjectId → User | Optional, `null` when unassigned |
| `dueAt` | Date | Required, calculated from `createdAt` and severity |
| `resolvedAt` | Date | Set on resolve, cleared on reopen, kept on close |
| `timeline` | Subdocument array | `action`, `note`, `by`, `at` |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

Indexes: `{status, createdAt}`, `{severity, createdAt}`, `{service}`, `{assignee}`, `{dueAt}`.

Timeline actions: `INCIDENT_CREATED`, `INCIDENT_ASSIGNED`, `SEVERITY_CHANGED`, `STATUS_CHANGED`, `INCIDENT_REOPENED`, `NOTE_ADDED`. There is no endpoint to edit or delete timeline entries.

### Concurrency mechanism

The `Incident` schema sets `optimisticConcurrency: true`. When an incident is loaded, Mongoose remembers its `__v` version. On `save()`, Mongoose sends an update filtered by both `_id` and `__v`, and increments `__v`. If a second request saved in between, the filter does not match and Mongoose throws a `VersionError`. `incidentService.saveIncident()` converts that error into HTTP 409 with a clear message. No locks and no extra packages are needed.

---

## Testing

Tests use Jest, Supertest and `mongodb-memory-server`. The test suite starts its own in-memory MongoDB, so **no local MongoDB is needed** to run tests. The Express app is exported separately from the listener (`src/app.js` vs `src/server.js`).

```powershell
cd server
npm test -- --runInBand
```

Test files:

| File | Covers |
|---|---|
| `tests/sla.test.js` | SLA deadlines for all severities, `isOverdue` for each status, MongoDB overdue filter |
| `tests/auth.test.js` | Register, duplicate email, invalid email, weak password, login, wrong password, missing/invalid token, `/me`, no admin self-registration |
| `tests/services.test.js` | Admin create/update, engineer forbidden, duplicate normalized names, activation and deactivation, inactive service rejected for new incidents, existing incidents keep references |
| `tests/incidents.test.js` | Creation rules, protected fields ignored, assignment at creation, validation errors, pagination, filters, sorting, regex-escaped search, overdue filter, detail, notes, timeline immutability, optimistic concurrency |
| `tests/permissions.test.js` | Assignment permissions, severity permissions and deadline recalculation, every valid and invalid status transition, engineer ownership rules, reopen rules, closed incident restrictions, `/api/users` access |
| `tests/dashboard.test.js` | Empty database, counts, status and severity distributions, overdue count, average resolution hours, reopened incidents excluded, recent incidents order |

### Actual test result (last run in this workspace)

```text
PASS tests/incidents.test.js
PASS tests/permissions.test.js
PASS tests/services.test.js
PASS tests/auth.test.js
PASS tests/dashboard.test.js
PASS tests/sla.test.js

Test Suites: 6 passed, 6 total
Tests:       91 passed, 91 total
Snapshots:   0 total
```

Frontend production build:

```text
vite v5.4.21 building for production...
✓ 144 modules transformed.
dist/index.html                   0.52 kB │ gzip:  0.32 kB
dist/assets/index-*.css          31.17 kB │ gzip:  6.54 kB
dist/assets/index-*.js          290.24 kB │ gzip: 92.54 kB
✓ built in 2.44s
```

### Manual integration checks performed

During development, the app was also run against a real local MongoDB instance and checked in a browser:

- Admin login, session restore after a full page reload, sign out.
- Engineer registration through the Register page, then engineer login.
- Engineer sidebar hides Services; opening `/services` as an Engineer redirects to the dashboard with an access-denied notice.
- Dashboard values came from the API and matched the stored incidents.
- Incident list loaded real paginated data.
- Status changed from the incident details page; the timeline gained a new entry with the real actor.
- Engineer created an incident through the form; the SEV2 deadline was 24 hours after creation and the assignment panel was not shown.

Not clicked through in the browser: the assign and severity actions, the reopen and close dialogs, the Services add/edit modal, filter and pagination controls beyond the first page, and mobile screen widths. Those code paths are covered by the API tests or were checked only by reading the code.

---

## Screenshots

Real screenshots captured from the running application are stored in `screenshots/`:

| File | Shows |
|---|---|
| `01-login.png` | Sign-in page |
| `02-dashboard.png` | Dashboard with KPI cards, severity and status charts, recent incidents and latest activity |
| `03-incidents.png` | Incident list with filters and table |
| `04-incident-details.png` | Incident detail with SLA panel, timeline and action panel |
| `05-services.png` | Admin services page |
| `06-register.png` | Registration form |
| `07-create-incident.png` | Create incident form |

The screenshots were taken against a local development database with sample incidents and a local dev Admin account.

---

## Deployment

The application is **not deployed**. Below is one practical deployment path.

1. **Database — MongoDB Atlas:** create a free cluster, add a database user, allow your backend host's IP addresses and copy the connection string.
2. **Backend — Render:**
   - Create a Web Service from the repository, root directory `server`.
   - Build command: `npm install`. Start command: `npm start`.
   - Environment variables: `NODE_ENV=production`, `PORT` (Render sets it automatically), `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL` (the Vercel URL), `BCRYPT_SALT_ROUNDS=12`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
   - Run the seed once from the Render shell: `npm run seed`.
3. **Frontend — Vercel:**
   - Import the repository, root directory `client`, framework preset Vite.
   - Build command `npm run build`, output directory `dist`.
   - Environment variable: `VITE_API_URL=https://<your-render-service>.onrender.com/api`.
   - Vercel needs a SPA rewrite so that client-side routes such as `/incidents/:id` reach `index.html` (for example a rewrite from `/(.*)` to `/index.html`).

The backend reads `PORT` and `CLIENT_URL` from the environment and does not assume localhost, so this setup works without code changes.

---

## Known limitations

- **Token storage:** the JWT is stored in `localStorage` (assessment requirement) instead of HttpOnly cookies.
- **No token revocation:** logout only removes the token from the browser. A copied token stays valid until it expires.
- **Timeline immutability:** the timeline is append-only through the service layer; MongoDB itself does not prevent a direct database edit.
- **Concurrency scope:** optimistic concurrency protects incident updates. Service updates and user updates do not use optimistic concurrency.
- **Required server for assignment UI:** the assignment dropdown only lists Engineers who already registered.
- **No pagination for services:** the Services page loads all services and filters in the browser. This is fine for a small catalog.
- **Time zones:** deadlines are stored and calculated in UTC. The UI shows them in the browser's local time zone.
- **SLA clock display:** the "Due in…" label refreshes once per minute while a page is open.
- **Average resolution time** counts every incident with a `resolvedAt` value (resolved or closed), measured from creation to resolution. Reopened incidents have `resolvedAt = null` and are excluded until they are resolved again.
- **Rate limiting** covers only the register and login endpoints.
- **No user administration UI:** promoting or removing accounts is done outside the application.
- **Test coverage** is focused on the API and business rules. There are no React component tests or end-to-end browser tests.

---

## Future enhancements

These are ideas only. They are not implemented.

- Refresh tokens and HttpOnly cookie sessions with CSRF protection.
- Email or push notifications when an incident becomes overdue or is assigned.
- Comments with attachments and @mentions.
- Saved filter views and CSV export for incidents and dashboard metrics.
- Team and per-service performance reports.
- Account management page for Admins (create Engineers, disable accounts).
- Audit log for service changes.
- Automated end-to-end tests with Playwright and React component tests.
- Pagination for services and a service detail page with related incidents.

---

## AI development experience

- **Tool used:** Buffy, the AI coding agent in Freebuff (this session). It wrote the backend, frontend, tests and documentation, ran the test suite, seed scripts, production frontend build and local browser checks.
- **Tools not used:** CodeZero and other AI tools were not used in this project. Nothing in this repository claims otherwise.
- **Human role:** the project owner reviewed the requirements, the resulting code and the verification results, and is responsible for understanding and explaining every part.

Record your own development activities in `AI_USAGE_LOG_TEMPLATE.md`. Only add rows for things that actually happened and that you verified yourself.

---

## GitHub submission

The project is ready to be committed. `.env` files, `node_modules` and `dist` are ignored by `.gitignore`.

```powershell
git init                      # only if the folder is not a Git repository yet
git status                    # check that no .env file or node_modules is staged
git add .
git commit -m "IncidentDesk Pro: full-stack incident management and SLA tracking platform"

# Create an empty public repository on GitHub first, then:
git remote add origin https://github.com/<your-username>/incidentdesk-pro.git
git branch -M main
git push -u origin main
```

Before sharing the repository, confirm:

- [ ] `git status` shows no `.env`, `node_modules` or `dist` files.
- [ ] `server/.env.example` and `client/.env.example` exist and contain no real secrets.
- [ ] `npm test` passes in `server/`.
- [ ] `npm run build` passes in `client/`.
- [ ] The README instructions work from a clean clone.

See `docs/IMPLEMENTATION_GUIDE.md` for a simple explanation of how each subsystem works.
