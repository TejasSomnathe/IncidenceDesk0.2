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
17. [AI development and review history](#ai-development-and-review-history)
18. [GitHub repository](#github-repository)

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

- Node.js 18 or newer and npm 9 or newer (documented project requirements; this audit ran on Node.js `v22.18.0` and npm `11.6.0`)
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
| `CLIENT_URL` | Comma-separated list of browser origins allowed by CORS. The example file uses `http://localhost:5173`; use the actual browser origin when making direct cross-origin API requests. |
| `NODE_ENV` | `development` or `production` |
| `BCRYPT_SALT_ROUNDS` | bcrypt cost factor (12 is a good default) |

### Frontend: `client/.env`

```powershell
Copy-Item client\.env.example client\.env
```

| Variable | Meaning |
|---|---|
| `VITE_API_URL` | API base URL. The example file sets `/api`, which uses the Vite dev proxy. For a deployed frontend, set the full backend URL ending in `/api`. |

> `.env` files are listed in `.gitignore`. Never commit real secrets.

The Vite development server listens on port `3000`, while the backend example's `CLIENT_URL` is `http://localhost:5173`. With the example frontend setting (`VITE_API_URL=/api`), Vite proxies API requests and removes the browser `Origin` header, so local development does not need a CORS exception. If the browser calls the API directly instead of using the proxy, set `CLIENT_URL` to the exact frontend origin. If `VITE_API_URL` is omitted, the frontend code falls back to `http://localhost:5000/api`.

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

> If you bypass the Vite proxy and call the backend directly from the browser, add the frontend's exact origin (including its port) to `CLIENT_URL` in `server/.env`.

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
| GET | `/api/health` | Public | Returns `{ data: { status, database } }`. Returns `503` if MongoDB is not connected. |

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

### Verified test result (audit run on 2026-12-24)

The commands were run from the `server/` and `client/` directories respectively. The audit environment was Node.js `v22.18.0` and npm `11.6.0`.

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

The frontend production build also completed:

```text
vite v5.4.21 building for production...
✓ 144 modules transformed.
✓ built in 2.29s
```

### Manual integration checks recorded during development

The original project record reports that the app was run against a local MongoDB instance and checked in a browser. These historical checks were not repeated during this documentation audit:

- Admin login, session restore after a full page reload, sign out.
- Engineer registration through the Register page, then engineer login.
- Engineer sidebar hides Services; opening `/services` as an Engineer redirects to the dashboard with an access-denied notice.
- Dashboard values came from the API and matched the stored incidents.
- Incident list loaded real paginated data.
- Status changed from the incident details page; the timeline gained a new entry with the real actor.
- Engineer created an incident through the form; the SEV2 deadline was 24 hours after creation and the assignment panel was not shown.

The original record says the assign and severity actions, reopen and close dialogs, Services add/edit modal, later filter and pagination pages, and mobile widths were not clicked through. API tests cover relevant backend rules, but do not replace browser testing of those UI flows.

---

## Screenshots

Real screenshots captured from the running application are stored in `screenshots/`:

| File | Shows |
|---|---|
| [01-login.png](screenshots/01-login.png) | Sign-in page |
| [02-dashboard.png](screenshots/02-dashboard.png) | Dashboard with KPI cards, severity and status charts, recent incidents and latest activity |
| [03-incidents.png](screenshots/03-incidents.png) | Incident list with filters and table |
| [04-incident-details.png](screenshots/04-incident-details.png) | Incident detail with SLA panel, timeline and action panel |
| [05-services.png](screenshots/05-services.png) | Admin services page |
| [06-register.png](screenshots/06-register.png) | Registration form |
| [07-create-incident.png](screenshots/07-create-incident.png) | Create incident form |

The screenshots were taken against a local development database with sample incidents and a local dev Admin account.

---

## Deployment

### Live deployment checked on 2026-12-24

- **Frontend:** [https://incidence-desk0-2.vercel.app/](https://incidence-desk0-2.vercel.app/). The root page returned HTTP `200` during this audit.
- **Backend API:** [https://incidencedesk0-2-2.onrender.com](https://incidencedesk0-2-2.onrender.com). This origin was found in the deployed frontend bundle. Its `/api/health` endpoint returned `healthy` with the database `connected` during this audit. A CORS preflight from the Vercel origin also returned HTTP `204` with the expected allow-origin header.
- **Scope of verification:** These checks establish that the frontend host and backend health endpoint were reachable at the time checked. They do not establish that every API workflow or production login works.
- **Client-side route limitation:** Direct requests to `/login` and `/dashboard` returned HTTP `404` during this audit. Add a Vercel SPA fallback to serve `index.html` for client-side routes before relying on direct links or browser refreshes for those paths.
- **Repository configuration:** No `vercel.json` or `render.yaml` deployment file is present. Provider settings are configured outside this repository and were not independently inspected.

### Deployment configuration reference

The live frontend and API are hosted at the URLs above. The public health response confirms a connected MongoDB database, but does not identify its provider; MongoDB Atlas is the database option documented for deployment. Provider dashboard settings are not stored in this repository.

- **Render backend:** root directory `server`, build command `npm install`, start command `npm start`. Configure runtime variables `NODE_ENV`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, and `BCRYPT_SALT_ROUNDS`. Render supplies `PORT`.
- **Vercel frontend:** root directory `client`, build command `npm run build`, output directory `dist`. Set `VITE_API_URL=https://incidencedesk0-2-2.onrender.com/api` and redeploy after changing it. Set Render's `CLIENT_URL` to `https://incidence-desk0-2.vercel.app`.
- **Admin and sample-service seed:** `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` are used by the seed script, not by normal API startup. To seed without a paid hosting shell, set those variables and the same `MONGODB_URI` used by Render in local `server/.env`, allow the local machine in Atlas Network Access if needed, then run `npm run seed` from `server/`. Remove any temporary IP allowlist entry afterward. The script does not reset an existing account's password or promote an existing Engineer.

The URLs above were verified during this audit. The provider root directories, build commands and environment-variable guidance below are based on the repository scripts; they are not a readout of the current hosting dashboards.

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
- **Vercel deep links:** at the audit date, direct requests to `/login` and `/dashboard` returned `404`; configure an SPA fallback before relying on direct navigation or refresh for client-side routes.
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

## AI development and review history

### Initial development (historical project record)

- **Tool recorded:** Buffy, the AI coding agent in Freebuff, is credited in the original project record with helping write the backend, frontend, tests and documentation, and with running the test suite, seed scripts, production frontend build and local browser checks. This describes the initial development record; it is not a result of the audit below.
- **CodeZero during initial development:** the original README states that CodeZero was not used during initial development. This historical statement is scoped to that phase and does not claim that no later review took place.
- **Human role:** the project owner reviewed requirements, code and verification results and is responsible for understanding and explaining the implementation.

### Subsequent Code0 review record

The repository includes `docs/CODE0_DEVELOPMENT_LOG.md`, but no independent Code0 session trace is available to verify its tool attribution or historical change claims. The log includes a nonexistent `POST /api/incidents/:id/status` route and says assignee/service validation was missing even though both checks are present in current source. Those claims are not presented here as verified Code0 work.

### Subsequent repository and deployment review (2026-12-24)

This assistant-led documentation audit independently:

- Compared the README and `docs/CODE0_DEVELOPMENT_LOG.md` with the current Express routes, controllers, environment examples, tests and screenshot files.
- Verified the deployed Vercel root page, the API base URL embedded in its bundle, Render's health response and the Vercel-origin CORS preflight. It also found that direct `/login` and `/dashboard` requests return `404`.
- Reviewed the Admin seed behavior and confirmed from the script that existing accounts are left unchanged.
- Ran the backend test suite (91 tests passed) and the frontend production build (144 modules transformed).

This review was assistant-led and is not attributed to Code0. No application source code was changed for this README audit.

Record future development activities in `AI_USAGE_LOG_TEMPLATE.md` only when they actually happen and can be verified.

---

## GitHub repository

This workspace already has a Git remote configured: [TejasSomnathe/IncidenceDesk0.2](https://github.com/TejasSomnathe/IncidenceDesk0.2). `.env` files, `node_modules` and `dist` are ignored by `.gitignore`.

```powershell
git status --short
git remote -v
```

Before sharing the repository, confirm:

- [ ] `git status` shows no `.env`, `node_modules` or `dist` files.
- [ ] `server/.env.example` and `client/.env.example` exist and contain no real secrets.
- [ ] `npm test -- --runInBand` passes from `server/`.
- [ ] `npm run build` passes from `client/`.
- [ ] The README instructions work from a clean clone.

See the [implementation guide](docs/IMPLEMENTATION_GUIDE.md) for a simple explanation of how each subsystem works.
