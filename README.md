# IncidentDesk Pro

### Full-Stack MERN Incident Management & SLA Monitoring Platform

<p align="center">
  A production-oriented incident management system designed to help software engineering teams report, track, assign, investigate and resolve technical incidents with structured workflows, role-based access control and SLA monitoring.
</p>

<p align="center">
  <a href="https://incidence-desk0-2.vercel.app/">Live Application</a> •
  <a href="https://github.com/TejasSomnathe/IncidenceDesk0.2">GitHub Repository</a>
</p>

---

## 1. Project Overview

**IncidentDesk Pro** is a full-stack incident management application developed using the MERN stack (MongoDB, Express.js, React.js and Node.js).

The application addresses a common problem in software engineering teams: managing production incidents through disconnected communication channels, spreadsheets and informal tracking systems.

Without a centralized incident management platform, teams can experience:

- Incidents without clearly assigned owners.
- Delayed responses and missed resolution deadlines.
- Difficulty tracking incident status and severity.
- Lack of accountability and activity history.
- Limited visibility into team performance and resolution metrics.

IncidentDesk Pro provides a centralized platform where administrators and engineers can manage the complete incident lifecycle, monitor SLA deadlines, collaborate through internal notes and track operational performance.

### Assessment Information

| Detail              | Information                                    |
| ------------------- | ---------------------------------------------- |
| Project             | IncidentDesk Pro                               |
| Assessment          | Software Developer Intern Technical Assessment |
| Organization        | Frigga Cloud Labs                              |
| Developer           | Tejas Prakash Somnathe                         |
| Application Type    | Full-Stack Web Application                     |
| Architecture        | MERN Stack                                     |
| Frontend Deployment | Vercel                                         |
| Backend Deployment  | Render                                         |
| Database            | MongoDB                                        |

## 2. Live Demo

**Live Application:** https://incidence-desk0-2.vercel.app/

**GitHub Repository:** https://github.com/TejasSomnathe/IncidenceDesk0.2

The application supports two user roles:

- **Admin:** Manages services, assigns engineers, controls incident severity and oversees incident operations.
- **Engineer:** Reports incidents, investigates assigned incidents, updates their status and adds internal notes.

An administrator account can be initialized using the backend seed script described in the setup instructions.

## 3. Key Features

### Authentication and Authorization

- User registration and login.
- JWT-based authentication.
- Password hashing using bcryptjs.
- Role-based access control (Admin and Engineer).
- Protected frontend routes.
- Server-side authorization middleware.
- Session restoration after browser refresh.
- Rate limiting for authentication endpoints.

### Incident Management

- Create and report technical incidents.
- Assign incidents to registered engineers.
- Define incident severity levels.
- Track incident status throughout its lifecycle.
- View complete incident information.
- Add internal notes.
- Maintain a chronological activity timeline.
- Reopen previously resolved incidents with an explanation.
- Prevent modifications to closed incidents.

### SLA Monitoring

The system calculates resolution deadlines according to incident severity.

| Severity | Resolution Target |
| -------- | ----------------: |
| SEV1     |           4 hours |
| SEV2     |          24 hours |
| SEV3     |          72 hours |

Features include:

- Automatic SLA deadline calculation.
- Dynamic overdue detection.
- Remaining-time indicators.
- Deadline recalculation when severity changes.
- Resolution timestamps and average resolution-time analytics.

SLA deadlines are calculated from the original incident creation time.

### Incident Lifecycle

The application implements a server-enforced state transition system.

```text
           Create Incident
                  |
                  v
                OPEN
                  |
                  v
            INVESTIGATING
                  |
                  v
              RESOLVED
                  |
             +----+----+
             |         |
             v         v
           CLOSED   REOPENED
                        |
                        v
                  INVESTIGATING
```

Business rules:

- An incident must have an assigned engineer before investigation begins.
- Engineers can investigate and resolve incidents assigned to them.
- Only administrators can close or reopen incidents.
- Reopening requires an explanation.
- Closed incidents are read-only.
- Invalid transitions are rejected by the backend.

### Dashboard and Analytics

- Total incident count.
- Active incident count.
- Open, investigating, resolved and closed counts.
- Severity distribution.
- Overdue incident count.
- Average resolution time.
- Recent incidents.
- Latest activity information.

Dashboard statistics are calculated using MongoDB aggregation pipelines rather than hardcoded values.

### Service Management

- Create and update services.
- Activate or deactivate services.
- Prevent duplicate service names.
- Restrict service administration to Admin users.
- Prevent inactive services from being selected for new incidents.

### Search, Filtering and Pagination

- Search incidents by relevant text.
- Filter by status.
- Filter by severity.
- Filter by service.
- Filter overdue incidents.
- Sort by supported incident fields.
- Server-side pagination.
- Configurable page size with a maximum limit of 100.

### Additional Engineering Features

- Centralized API error handling.
- Request validation.
- Optimistic concurrency control.
- Append-only activity timeline.
- MongoDB indexing.
- Responsive interface.
- Loading, empty and error states.
- Reusable frontend components.

## 4. Technology Stack

### Frontend

| Technology        | Purpose                                    |
| ----------------- | ------------------------------------------ |
| React.js          | Component-based user interface             |
| React Router DOM  | Client-side routing                        |
| Vite              | Development server and production bundling |
| Axios             | HTTP communication with backend APIs       |
| Context API       | Global authentication state                |
| JavaScript (ES6+) | Application logic                          |
| Custom CSS        | Responsive styling and UI design           |

### Backend

| Technology         | Purpose                               |
| ------------------ | ------------------------------------- |
| Node.js            | JavaScript runtime                    |
| Express.js         | REST API development                  |
| Mongoose           | MongoDB object modeling               |
| JSON Web Token     | Authentication                        |
| bcryptjs           | Password hashing                      |
| Helmet             | HTTP security headers                 |
| CORS               | Cross-origin request configuration    |
| Morgan             | Development request logging           |
| express-rate-limit | Authentication endpoint rate limiting |
| dotenv             | Environment configuration             |

### Database

**MongoDB**

Mongoose is used to define schemas, relationships, validation rules, indexes and database operations.

### Testing and Development

| Tool                  | Purpose                                                           |
| --------------------- | ----------------------------------------------------------------- |
| Jest                  | Automated testing                                                 |
| Supertest             | HTTP API testing                                                  |
| MongoDB Memory Server | Isolated in-memory database testing                               |
| Code0                 | AI-assisted development, code understanding, debugging and review |
| Git and GitHub        | Version control and source code management                        |
| Vercel                | Frontend deployment                                               |
| Render                | Backend deployment                                                |

## 5. Application Architecture

IncidentDesk Pro follows a modular client-server architecture.

```text
                  USER
                    |
                    v
          REACT APPLICATION
                    |
          +---------+---------+
          |                   |
          v                   v
      React Pages        Auth Context
          |                   |
          +---------+---------+
                    |
                    v
              Axios API
                    |
              HTTP / REST
              Bearer JWT
                    |
                    v
             EXPRESS SERVER
                    |
              ROUTE LAYER
                    |
           AUTH / ROLE MIDDLEWARE
                    |
                    v
             CONTROLLERS
                    |
                    v
              SERVICES
                    |
                    v
             MONGOOSE MODELS
                    |
                    v
                MONGODB
```

### Backend Architecture

The backend follows a layered architecture to separate responsibilities.

| Layer       | Responsibility                                                   |
| ----------- | ---------------------------------------------------------------- |
| Routes      | Define API endpoints and middleware                              |
| Controllers | Handle requests and responses                                    |
| Services    | Implement business logic and database operations                 |
| Models      | Define database schemas and validation                           |
| Middleware  | Authentication, authorization and error handling                 |
| Utils       | Shared helpers, validators, SLA calculations and token utilities |

### Authentication Flow

1. Users register or log in through the React application.
2. The backend validates credentials.
3. Passwords are compared against bcrypt hashes.
4. A JWT is issued after successful authentication.
5. The frontend stores the token in localStorage.
6. Axios attaches the token to protected API requests.
7. The backend verifies the token and retrieves the current user from MongoDB.
8. Authorization middleware checks the user's actual database role.

Public registration always creates an Engineer account. Users cannot grant themselves administrator privileges through the registration request.

### Role-Based Access Control

| Functionality                      | Admin | Engineer |
| ---------------------------------- | :---: | :------: |
| Register an account                |   —   |   Yes    |
| Login                              |  Yes  |   Yes    |
| View dashboard                     |  Yes  |   Yes    |
| Create incidents                   |  Yes  |   Yes    |
| View incidents                     |  Yes  |   Yes    |
| Assign engineers                   |  Yes  |    No    |
| Change severity                    |  Yes  |    No    |
| Update permitted incident statuses |  Yes  |   Yes    |
| Add internal notes                 |  Yes  |   Yes    |
| Reopen incidents                   |  Yes  |    No    |
| Close incidents                    |  Yes  |    No    |
| Manage services                    |  Yes  |    No    |

Authorization is enforced on the backend, not merely by hiding frontend controls.

## 6. Database Design

The application uses three primary MongoDB collections.

### User Collection

| Field        | Description                |
| ------------ | -------------------------- |
| name         | User's name                |
| email        | Unique, normalized email   |
| passwordHash | Securely hashed password   |
| role         | Admin or Engineer          |
| createdAt    | Account creation timestamp |
| updatedAt    | Last update timestamp      |

### Service Collection

| Field       | Description                    |
| ----------- | ------------------------------ |
| name        | Service name                   |
| nameKey     | Normalized unique service name |
| description | Service description            |
| isActive    | Service availability           |
| createdAt   | Creation timestamp             |
| updatedAt   | Last update timestamp          |

### Incident Collection

| Field       | Description                   |
| ----------- | ----------------------------- |
| title       | Incident title                |
| description | Detailed incident description |
| service     | Reference to Service          |
| severity    | SEV1, SEV2 or SEV3            |
| status      | Current lifecycle status      |
| reportedBy  | Reference to User             |
| assignee    | Assigned Engineer reference   |
| dueAt       | SLA deadline                  |
| resolvedAt  | Resolution timestamp          |
| timeline    | Array of activity entries     |
| createdAt   | Creation timestamp            |
| updatedAt   | Last update timestamp         |

### Database Relationships

```text
USER
 |
 +------ Reported Incidents
 |
 +------ Assigned Incidents
 |
 +------ Timeline Activities

SERVICE
 |
 +------ Multiple Incidents

INCIDENT
 |
 +------ Reporter (User)
 |
 +------ Assignee (User)
 |
 +------ Service (Service)
 |
 +------ Timeline Entries
```

### Database Indexing

The Incident model uses indexes to support common queries:

- Status and creation date.
- Severity and creation date.
- Service reference.
- Assignee reference.
- SLA deadline.

### Concurrency Control

One important engineering feature is optimistic concurrency control.

The Incident schema uses Mongoose's `optimisticConcurrency: true` option.

When multiple users attempt to update the same incident, the version key (`__v`) helps detect stale updates.

If another request modifies the incident first, the stale update fails with a version conflict and the API returns HTTP 409.

This helps prevent accidental overwriting of concurrent changes without requiring database locks.

## 7. Project Folder Structure

```text
IncidenceDesk0.2/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   │   ├── axios.js
│   │   │   ├── authApi.js
│   │   │   ├── incidentApi.js
│   │   │   ├── serviceApi.js
│   │   │   ├── dashboardApi.js
│   │   │   └── userApi.js
│   │   │
│   │   ├── components/
│   │   │   ├── common/
│   │   │   ├── dashboard/
│   │   │   ├── incidents/
│   │   │   └── layout/
│   │   │
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── styles/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   │
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── scripts/
│   │   ├── seedAdmin.js
│   │   └── seedServices.js
│   │
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   │
│   ├── tests/
│   ├── .env.example
│   └── package.json
│
├── docs/
│   ├── IMPLEMENTATION_GUIDE.md
│   └── CODE0_DEVELOPMENT_LOG.md
│
├── screenshots/
│   ├── 01-login.png
│   ├── 02-dashboard.png
│   ├── 03-incidents.png
│   ├── 04-incident-details.png
│   ├── 05-services.png
│   ├── 06-register.png
│   └── 07-create-incident.png
│
├── AI_USAGE_LOG_TEMPLATE.md
├── .gitignore
└── README.md
```

## 8. Installation and Setup

### Prerequisites

Install the following:

- Node.js 18 or newer.
- npm 9 or newer.
- MongoDB 6 or newer, or a MongoDB Atlas account.
- Git.

### Step 1: Clone the Repository

```bash
git clone https://github.com/TejasSomnathe/IncidenceDesk0.2.git

cd IncidenceDesk0.2
```

### Step 2: Install Dependencies

Backend:

```bash
cd server
npm install
```

Frontend:

```bash
cd ../client
npm install
```

### Step 3: Configure Environment Variables

Create the backend environment file:

```bash
cd ../server
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS/Linux:

```bash
cp .env.example .env
```

Configure `server/.env`:

```env
PORT=5000

MONGODB_URI=mongodb://127.0.0.1:27017/incidentdesk

JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=1d

ADMIN_NAME=System Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_secure_password

CLIENT_URL=http://localhost:3000

NODE_ENV=development
BCRYPT_SALT_ROUNDS=12
```

Create the frontend environment file:

```bash
cd ../client
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS/Linux:

```bash
cp .env.example .env
```

Configure `client/.env`:

```env
VITE_API_URL=/api
```

For production, configure `VITE_API_URL` with the deployed backend URL ending in `/api`.

**Important:** Never commit real environment variables, passwords, database credentials or JWT secrets to GitHub.

## 9. Running the Application

### Step 1: Start MongoDB

Ensure that your local MongoDB service is running or configure a valid MongoDB Atlas connection string.

### Step 2: Seed Admin and Sample Services

From the `server` directory:

```bash
npm run seed
```

The seed process initializes:

- An administrator account using environment variables.
- Sample services for incident creation.

The seed scripts are idempotent and do not overwrite an existing administrator account.

### Step 3: Start the Backend

```bash
cd server
npm run dev
```

The backend runs at:

```text
http://localhost:5000
```

Health endpoint:

```text
http://localhost:5000/api/health
```

### Step 4: Start the Frontend

Open another terminal:

```bash
cd client
npm run dev
```

Open:

```text
http://localhost:3000
```

The Vite development server proxies API requests to the Express backend.

### Step 5: Login

Use the administrator credentials configured in `server/.env`.

Engineers can register through the application's registration page.

## 10. API Documentation

All API endpoints are prefixed with `/api`.

### Standard Response Structure

Successful response:

```json
{
  "data": {}
}
```

Error response:

```json
{
  "error": {
    "message": "Human-readable error message"
  }
}
```

### HTTP Status Codes

| Status | Meaning                        |
| ------ | ------------------------------ |
| 200    | Successful request             |
| 201    | Resource created               |
| 400    | Invalid input                  |
| 401    | Authentication required        |
| 403    | Permission denied              |
| 404    | Resource not found             |
| 409    | Conflict or duplicate resource |
| 500    | Internal server error          |
| 503    | Service unavailable            |

### Health API

| Method | Endpoint      | Access |
| ------ | ------------- | ------ |
| GET    | `/api/health` | Public |

Checks backend and database connectivity.

### Authentication APIs

| Method | Endpoint             | Access        |
| ------ | -------------------- | ------------- |
| POST   | `/api/auth/register` | Public        |
| POST   | `/api/auth/login`    | Public        |
| GET    | `/api/auth/me`       | Authenticated |

### User APIs

| Method | Endpoint     | Access |
| ------ | ------------ | ------ |
| GET    | `/api/users` | Admin  |

Returns registered Engineer accounts for assignment.

### Service APIs

| Method | Endpoint            | Access        |
| ------ | ------------------- | ------------- |
| GET    | `/api/services`     | Authenticated |
| POST   | `/api/services`     | Admin         |
| PATCH  | `/api/services/:id` | Admin         |

### Incident APIs

| Method | Endpoint                      | Access                          |
| ------ | ----------------------------- | ------------------------------- |
| GET    | `/api/incidents`              | Authenticated                   |
| POST   | `/api/incidents`              | Authenticated                   |
| GET    | `/api/incidents/:id`          | Authenticated                   |
| PATCH  | `/api/incidents/:id/assign`   | Admin                           |
| PATCH  | `/api/incidents/:id/severity` | Admin                           |
| PATCH  | `/api/incidents/:id/status`   | Authenticated, role rules apply |
| POST   | `/api/incidents/:id/notes`    | Authenticated                   |

Incident listing supports:

- `page`
- `limit`
- `status`
- `severity`
- `service`
- `overdue`
- `q`
- `sortBy`
- `sortOrder`

### Dashboard API

| Method | Endpoint                 | Access        |
| ------ | ------------------------ | ------------- |
| GET    | `/api/dashboard/summary` | Authenticated |

Returns dashboard metrics, severity distribution, incident counts, overdue statistics and recent activity.

## 11. Validation and Error Handling

Validation and business rules are enforced on the backend to prevent unauthorized or invalid operations.

Examples include:

- Invalid email addresses are rejected.
- Weak passwords are rejected.
- Duplicate email addresses are prevented.
- Duplicate service names are prevented.
- Invalid severity values are rejected.
- Invalid incident transitions are rejected.
- Engineers cannot modify incidents assigned to other engineers.
- Closed incidents cannot be modified.
- Empty or excessively long internal notes are rejected.
- Invalid MongoDB identifiers are handled appropriately.
- Concurrent modification conflicts return HTTP 409.

The backend uses centralized error-handling middleware and reusable error utilities.

## 12. Testing and Debugging

Testing was performed to validate the backend business logic, API behavior, database operations and production frontend build.

### Testing Technologies

- Jest
- Supertest
- MongoDB Memory Server

The test environment uses an isolated in-memory MongoDB database.

### Automated Test Coverage

| Test Suite            | Coverage                                                    |
| --------------------- | ----------------------------------------------------------- |
| `auth.test.js`        | Registration, login, authentication and invalid credentials |
| `services.test.js`    | Service creation, updates and duplicate validation          |
| `incidents.test.js`   | Incident creation, updates, filtering and concurrency       |
| `permissions.test.js` | Role authorization and lifecycle transitions                |
| `dashboard.test.js`   | Dashboard aggregation and statistics                        |
| `sla.test.js`         | SLA calculations and overdue detection                      |

### Recorded Test Results

The documented verification run on December 24, 2026, reported:

```text
Test Suites: 6 passed, 6 total
Tests:       91 passed, 91 total
Snapshots:   0 total
```

Frontend production build:

```text
Vite production build

144 modules transformed
Build completed successfully
```

### Run Tests

From the backend directory:

```bash
npm test -- --runInBand
```

### Build Frontend

From the frontend directory:

```bash
npm run build
```

**Testing scope:** The automated tests primarily cover backend APIs and business rules. They do not replace complete end-to-end browser testing.

## 13. Application Screenshots

The following screenshots are included in the repository.

### Login Page

![Login Page](screenshots/01-login.png)

### Dashboard

![Dashboard](screenshots/02-dashboard.png)

### Incident Management

![Incident List](screenshots/03-incidents.png)

### Incident Details and Activity Timeline

![Incident Details](screenshots/04-incident-details.png)

### Service Management

![Services](screenshots/05-services.png)

### Registration

![Registration](screenshots/06-register.png)

### Create Incident

![Create Incident](screenshots/07-create-incident.png)

## 14. AI-Assisted Development Using Code0

Code0 was used as an AI development assistant during development and subsequent review iterations of IncidentDesk Pro.

The purpose of using Code0 was to improve development efficiency, understand the existing implementation, assist with component and API development, investigate errors, review backend logic and support debugging and testing.

AI-generated suggestions were treated as development assistance rather than automatically accepted as correct implementations.

The final implementation was reviewed and important behavior was independently checked against the source code, API responses and automated tests.

### Code0 Development Activities

#### 1. Project Understanding and Architecture Review

**Activity:** Used Code0 to understand the existing MERN project structure, frontend-backend communication and separation of application responsibilities.

**How Code0 helped:**

- Explained the relationship between React components, API modules and backend routes.
- Helped navigate the existing codebase.
- Assisted in identifying the responsibilities of controllers, services, middleware and models.
- Helped understand the overall application request flow.

**Independent verification:**
Reviewed the actual folder structure, Express route definitions, service modules and React API integration.

**Outcome:** Improved understanding of the application architecture and maintainability.

#### 2. Frontend Component and API Development Assistance

**Activity:** Used Code0 to assist with React component development and integration with backend APIs.

**How Code0 helped:**

- Assisted with understanding component responsibilities.
- Helped review API request and response handling.
- Supported frontend-backend integration.
- Assisted in identifying inconsistent UI states and API handling issues.

**Independent verification:**
Checked API endpoints, request payloads, response structures and actual application behavior.

**Outcome:** Improved frontend integration and consistency across application workflows.

#### 3. Backend Debugging and Error Correction

**Activity:** Used Code0 to investigate backend issues and review API implementation.

**How Code0 helped:**

- Assisted in tracing errors across routes, controllers and services.
- Helped analyze validation and authorization behavior.
- Supported investigation of incorrect request handling.
- Suggested approaches for improving error handling and debugging.

**Independent verification:**
Reviewed the corresponding backend source code, checked endpoint methods and verified relevant behavior using automated API tests.

**Outcome:** Improved understanding of backend errors, validation requirements and API reliability.

#### 4. Database and Business Logic Review

**Activity:** Used Code0 to assist in understanding MongoDB models and reviewing incident-management business rules.

**How Code0 helped:**

- Explained Mongoose schemas and document relationships.
- Helped inspect database validation and query behavior.
- Assisted in understanding SLA calculations.
- Supported review of incident status transitions and concurrency handling.

**Independent verification:**
Checked model definitions, service-layer implementation, MongoDB operations and relevant test cases.

**Outcome:** Improved confidence in database operations and business-rule implementation.

#### 5. Testing, Refactoring and Final Code Review

**Activity:** Used Code0 to assist with code review, debugging and identifying potential missing test scenarios.

**How Code0 helped:**

- Assisted in reviewing existing implementation.
- Suggested areas for edge-case testing.
- Helped analyze potential error scenarios.
- Supported code readability and refactoring discussions.
- Assisted in understanding test failures and debugging approaches.

**Independent verification:**
Executed the Jest and Supertest test suite, reviewed test assertions and checked the frontend production build.

**Outcome:** Improved code understanding, testing discipline and maintainability.

### Independent Developer Verification

Code0 was used as an assistant, not as a replacement for engineering judgment.

The following responsibilities remained part of the developer's work:

- Understanding application requirements.
- Reviewing generated code and proposed changes.
- Checking API methods and authorization rules.
- Validating database operations.
- Running tests and examining failures.
- Verifying application behavior.
- Reviewing security considerations.
- Documenting implementation decisions and known limitations.

The original project foundation and later Code0-assisted review activities are distinguished in the development history. Code0 assistance is not presented as proof that every line of the application was generated by Code0.

For additional development notes, see:

- `docs/CODE0_DEVELOPMENT_LOG.md`
- `AI_USAGE_LOG_TEMPLATE.md`
- `docs/IMPLEMENTATION_GUIDE.md`

## 15. Deployment

The application uses separate frontend and backend deployments.

| Component | Platform |
| --------- | -------- |
| Frontend  | Vercel   |
| Backend   | Render   |
| Database  | MongoDB  |

### Frontend Deployment

Recommended Vercel configuration:

| Setting          | Value           |
| ---------------- | --------------- |
| Root Directory   | `client`        |
| Build Command    | `npm run build` |
| Output Directory | `dist`          |

Environment variable:

```env
VITE_API_URL=https://incidencedesk0-2-2.onrender.com/api
```

### Backend Deployment

Recommended Render configuration:

| Setting        | Value         |
| -------------- | ------------- |
| Root Directory | `server`      |
| Build Command  | `npm install` |
| Start Command  | `npm start`   |

Configure the backend environment variables using the deployment environment settings.

Ensure that `CLIENT_URL` matches the deployed frontend origin.

### Production Health Check

```text
GET /api/health
```

This endpoint reports the application and database connectivity status.

**Deployment verification note:** The December 24, 2026 verification recorded a successful frontend root response and a healthy backend/database connection. Direct requests to `/login` and `/dashboard` returned 404 during that check. Configure and verify a Vercel SPA fallback before considering deep-link navigation fully resolved.

## 16. Known Limitations

The following limitations are documented honestly rather than presenting the application as a fully production-hardened enterprise platform.

1. JWT tokens are stored in localStorage. HttpOnly cookies would offer stronger protection against token theft through XSS.
2. Logout removes the browser token but does not revoke an already copied token before expiration.
3. The incident timeline is append-only through application services, but direct database modifications are not prevented.
4. Optimistic concurrency protection is implemented for incidents, not all collections.
5. Engineer assignment requires registered Engineer accounts.
6. The service management page does not currently use server-side pagination.
7. SLA deadlines are stored in UTC and displayed in the browser's local timezone.
8. Rate limiting currently covers registration and login endpoints.
9. There is no dedicated user-administration interface.
10. Automated testing focuses on backend APIs and business rules; React component and end-to-end browser tests are not included.
11. The last documented deployment check identified missing SPA fallback behavior for direct client-side routes; this must be rechecked after deployment configuration changes.

## 17. Future Enhancements

Potential future improvements include:

- HttpOnly cookie authentication and refresh-token rotation.
- Email and push notifications for overdue incidents.
- Incident attachments and collaborative comments.
- Advanced analytics and service-level performance reports.
- CSV export for incident records.
- Saved search filters.
- Dedicated user-management functionality.
- Audit logs for administrative changes.
- React component tests.
- End-to-end testing with Playwright.
- Service pagination and service-specific analytics.

These are planned enhancements and are not represented as currently implemented features.

## 18. Developer and Repository Information

**Developer:** Tejas Prakash Somnathe

**GitHub:** https://github.com/TejasSomnathe

**Project Repository:** https://github.com/TejasSomnathe/IncidenceDesk0.2

**Live Application:** https://incidence-desk0-2.vercel.app/

### Final Note

IncidentDesk Pro was developed to demonstrate practical full-stack engineering skills, including application architecture, REST API development, database design, authentication, authorization, business-rule enforcement, error handling, testing and deployment.

The project also demonstrates responsible AI-assisted development through Code0, with emphasis on understanding, reviewing and independently validating implementation decisions.

The objective was not simply to create an application that works, but to build a structured system whose technical decisions and implementation can be explained and defended.

---

**Built with React.js, Node.js, Express.js, MongoDB and Code0.**
