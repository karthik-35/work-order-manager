# Work Order Manager

A full-stack web application for managing maintenance and service work orders. Teams can create, assign, track, and close work orders with role-based access control and SLA deadline enforcement.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Features](#features)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [Running Locally](#running-locally)
- [Running Tests](#running-tests)
- [API Reference](#api-reference)
- [CI/CD](#cicd)

---

## Overview

Work Order Manager provides a RESTful API backend and a React frontend for end-to-end work order lifecycle management. Admins create and delete work orders; technicians update status and log progress. SLA due dates are stored and indexed at the database level for efficient overdue queries.

---

## Tech Stack

| Layer      | Technology                                            |
|------------|-------------------------------------------------------|
| Frontend   | React 18, React Router v6, Vite 5                     |
| Backend    | Node.js 20, Express 4                                 |
| Database   | PostgreSQL (via `pg`)                                 |
| Auth       | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`          |
| Validation | `express-validator`                                   |
| Testing    | Jest 29, Supertest                                    |
| CI/CD      | GitHub Actions                                        |
| Linting    | ESLint 8, Prettier 3                                  |

---

## Features

- **JWT Authentication** — register, login, and `/me` endpoints with token-based session management
- **Role-based access control** — `admin` role can create and delete work orders; `technician` role can list, view, and update
- **Work order lifecycle** — statuses: `open` → `in_progress` → `completed` / `cancelled`; priorities: `low`, `medium`, `high`, `critical`
- **SLA tracking** — `sla_due_at` timestamp stored per order with a partial index on non-terminal statuses for fast overdue queries
- **Pagination & filtering** — list endpoint accepts `page`, `limit`, `status`, and `priority` query parameters
- **Input validation** — all request bodies and query params are validated with `express-validator` before reaching the database
- **Health check** — `GET /health` returns `{"status":"ok"}` for uptime monitoring

---

## Project Structure

```
work-order-manager/
├── .github/
│   └── workflows/ci.yml          # CI pipeline: lint, test, build
├── backend/
│   ├── migrations/
│   │   └── 001_initial.sql       # Schema: users, work_orders, indexes, triggers
│   ├── src/
│   │   ├── config/database.js    # pg Pool configuration
│   │   ├── controllers/          # authController, workOrderController
│   │   ├── middleware/           # auth (JWT verify + requireRole), errorHandler, validate
│   │   ├── models/               # User, WorkOrder (query helpers + constants)
│   │   ├── routes/               # /api/auth, /api/work-orders
│   │   └── app.js                # Express entry point
│   ├── tests/
│   │   ├── unit/workOrder.test.js
│   │   └── integration/api.test.js
│   └── .env.example
└── frontend/
    └── src/
        ├── components/           # Login, ProtectedRoute
        ├── context/AuthContext.jsx
        ├── pages/Dashboard.jsx
        └── main.jsx
```

---

## Prerequisites

- **Node.js** v20+
- **npm** v9+
- **PostgreSQL** v14+

---

## Environment Variables

Copy `.env.example` to `.env` inside the `backend/` directory and fill in the values:

```bash
test -f backend/.env || cp backend/.env.example backend/.env
```

| Variable         | Description                                 | Default / Example                  |
|------------------|---------------------------------------------|------------------------------------|
| `NODE_ENV`       | Runtime environment                         | `development`                      |
| `HOST`           | Backend bind address; override explicitly for deployment | `127.0.0.1` |
| `PORT`           | Port the API server listens on              | `3001`                             |
| `DB_HOST`        | PostgreSQL host                             | `localhost`                        |
| `DB_PORT`        | PostgreSQL port                             | `5432`                             |
| `DB_NAME`        | Application database name                   | `work_orders_db`                   |
| `DB_USER`        | PostgreSQL user                             | `postgres`                         |
| `DB_PASSWORD`    | PostgreSQL password                         | `your_password`                    |
| `JWT_SECRET`     | Required private random signing secret, at least 32 bytes | No default |
| `JWT_EXPIRES_IN` | JWT expiry duration                         | `24h`                              |
| `TEST_DB_NAME`   | Separate database used by Jest tests        | `work_orders_test_db`              |

> **Never commit `.env` to version control.** Use a secrets manager or CI environment secrets in production.

Set `JWT_SECRET` privately before starting the backend. Generate a fresh value
locally with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
and save it only in `backend/.env` or your runtime environment. Startup rejects
missing, blank, or shorter-than-32-byte secrets. Existing local `.env` files are
preserved; replace any exposed signing secret manually when authorized. Changing
it invalidates existing tokens. Tests supply explicit test-only secrets and do
not load the local `.env` through runtime configuration.

The backend binds to `127.0.0.1` by default. Set `HOST` explicitly only when the
backend should accept connections from another interface.

The root `.gitignore` prepares local environment files, dependencies, coverage,
and build output to be excluded. Previously tracked files remain tracked until a
separate index cleanup; adding ignore rules does not remove secrets from history.

---

## Database Setup

1. Create the application and test databases:

```sql
CREATE DATABASE work_orders_db;
CREATE DATABASE work_orders_test_db;
```

2. Run the migration against both:

```bash
psql -U postgres -d work_orders_db      -f backend/migrations/001_initial.sql
psql -U postgres -d work_orders_test_db -f backend/migrations/001_initial.sql
```

The migration creates the `users` and `work_orders` tables, query indexes (status, priority, assigned user, created date, SLA), and `updated_at` auto-update triggers.

---

## Running Locally

### Backend

```bash
cd backend
npm install
npm run dev        # nodemon — restarts on file changes, default port 3001
```

### Frontend

```bash
cd frontend
npm install
npm run dev        # Vite dev server, default http://localhost:5173
```

Verify the API is up:

```bash
curl http://localhost:3001/health
# {"status":"ok"}
```

---

## Running Tests

All tests live in `backend/tests/`. Integration tests require a running PostgreSQL instance with `TEST_DB_NAME` created and migrated (see [Database Setup](#database-setup)).

```bash
cd backend

# All tests with coverage report
npm test

# Unit tests only (no database required)
npm run test:unit

# Integration tests only
npm run test:integration
```

Coverage is collected from `src/**/*.js`. Jest enforces a minimum of **60% line coverage** and will fail the suite if this threshold is not met. Reports are written to `backend/coverage/`.

---

## API Reference

All `/api/work-orders` routes require `Authorization: Bearer <token>`.

### Auth

| Method | Path                  | Access | Description               |
|--------|-----------------------|--------|---------------------------|
| POST   | `/api/auth/register`  | Public | Create a new user account |
| POST   | `/api/auth/login`     | Public | Obtain a JWT              |
| GET    | `/api/auth/me`        | Any    | Return current user info  |

**Register / Login request body:**

```json
{
  "email": "user@example.com",
  "password": "minimum8chars",
  "name": "Jane Smith"
}
```

Public registration always creates a `technician`. Requests containing `role`
are rejected. Administrator accounts must be provisioned through a trusted
administrative process; this API does not offer public administrator creation.

### Work Orders

| Method | Path                   | Access     | Description                                |
|--------|------------------------|------------|--------------------------------------------|
| GET    | `/api/work-orders`     | Any auth   | List work orders (paginated, filterable)   |
| GET    | `/api/work-orders/:id` | Any auth   | Get a single work order                    |
| POST   | `/api/work-orders`     | Admin only | Create a work order                        |
| PATCH  | `/api/work-orders/:id` | Any auth   | Update fields or change status             |
| DELETE | `/api/work-orders/:id` | Admin only | Delete a work order                        |

**List query parameters:**

| Param      | Type    | Constraints       | Description              |
|------------|---------|-------------------|--------------------------|
| `page`     | integer | min: 1            | Page number (default: 1) |
| `limit`    | integer | min: 1, max: 100  | Results per page         |
| `status`   | string  | see values below  | Filter by status         |
| `priority` | string  | see values below  | Filter by priority       |

**Allowed values:**

| Field      | Values                                          |
|------------|-------------------------------------------------|
| `status`   | `open`, `in_progress`, `completed`, `cancelled` |
| `priority` | `low`, `medium`, `high`, `critical`             |

---

## CI/CD

GitHub Actions runs on every push to `main` / `develop` and on pull requests targeting `main`.

### Backend job (`ubuntu-latest`, Node 20)

1. `npm ci` — install dependencies
2. `npm run lint` — ESLint
3. Prettier format check
4. `npm run test:unit` — unit tests
5. `npm run test:integration` — integration tests
6. Upload `backend/coverage/` as a build artifact

### Frontend job (`ubuntu-latest`, Node 20)

1. `npm ci` — install dependencies
2. `npm run lint` — ESLint
3. Prettier format check
4. `npm run build` — production Vite build

See [`.github/workflows/ci.yml`](.github/workflows/ci.yml) for the full configuration.
