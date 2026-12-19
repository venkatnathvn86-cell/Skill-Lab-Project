# Vehicle Service Centre — Job Card Management System

Angular frontend + Spring Boot REST backend + MySQL database, built per
`Vehicle_Service_Centre_Job_Card_Management_System.pdf` (in the parent folder).

**Workflow:** Register customer → register vehicle → create service booking →
convert booking to a job card → allocate technician → OPEN → IN_PROGRESS →
COMPLETED → DELIVERED. Cost is estimated from `labourEstimate` on the job card;
payment/invoicing, spare-parts inventory, insurance and security are out of scope.

## Project structure

```
vehicle-service-system/
├── frontend/                 Angular 22 (standalone components, Router, Reactive Forms, HttpClient)
│   └── src/app/
│       ├── pages/            dashboard, customers, vehicles, bookings, technicians, job-cards, job-card-detail
│       ├── shared/           status-badge, confirm-dialog (reusable components)
│       ├── services/         api.service.ts (typed HttpClient calls for every endpoint)
│       └── models.ts
├── backend/                  Spring Boot 3.3.5 / Java 21
│   └── src/main/java/com/vsc/vehicle_service/
│       ├── controller/       REST controllers (/api/...)
│       ├── service/          business rules + status-transition guards
│       ├── repository/       Spring Data JPA repositories
│       ├── model/            5 entities + enums
│       ├── dto/              request/response records with validation
│       └── exception/        JSON error responses (400/404/409)
├── database/
│   ├── schema.sql            MySQL InnoDB DDL: PKs, FKs, UNIQUE business keys, CHECKs (also creates DB + user)
│   └── sample-data.sql       demo customer/vehicle/technician/booking/job-card
├── docs/
│   ├── ER.md                 ER diagram (Mermaid) with 1-to-many / 1-to-1 relationships
│   └── postman-collection.json  importable Postman collection (all CRUD + business-rule scenarios)
└── docker-compose.yml        MySQL 8.0 only (backend & frontend run on the host)
```

## Entities (5, per PDF §4)

| Entity | Table | Unique business key | Relationship |
|---|---|---|---|
| Customer | `customers` | `customer_code` | 1 ──< many Vehicles |
| Vehicle | `vehicles` | `registration_number` | many ── 1 Customer |
| ServiceBooking | `service_bookings` | `booking_number` | many ── 1 Vehicle |
| Technician | `technicians` | `technician_code` | 1 ──< many JobCards (optional per card) |
| JobCard | `job_cards` | `job_card_number`, `booking_id` (one card per booking) | 1 ── 1 Booking |

## Business rules enforced in the backend

- Duplicate vehicle registration / codes / numbers → **409 Conflict**.
- A booking can generate **one** job card; creating it moves the booking to `CONVERTED`. Cancelled bookings cannot be converted.
- Job status transitions only: `OPEN → IN_PROGRESS → COMPLETED → DELIVERED`, `IN_PROGRESS ↔ ON_HOLD`, `ON_HOLD → IN_PROGRESS`. Anything else → **400**.
- **Completed/delivered job cards cannot be deleted** → 400.
- `labourEstimate` must be ≥ 0, `promisedDate ≥ openedDate`, `preferredDate ≥ bookingDate`, odometer ≥ 0, year 1980–2100 → validation/400.
- A technician who is `ON_LEAVE` cannot be allocated → 400.
- Deleting a customer/vehicle/booking/technician that has linked rows → 400 (FK protection).
- Validation errors return JSON: `{timestamp, status, error, message, fieldErrors}`.

## Run it

### 1. Database (pick one)

**Option A — Docker (recommended):**
```bash
cd vehicle-service-system
docker compose up -d          # MySQL on localhost:3306, schema auto-applied
DB_USERNAME=vsc_user DB_PASSWORD=vsc_pass ./run-backend.sh   # backend against the Docker DB
```

**Option B — local MySQL 8:**
```bash
mysql -u root -p < database/schema.sql        # creates vehicle_service_db + vsc_user/vsc_pass
mysql -u root -p vehicle_service_db < database/sample-data.sql   # optional demo data
```

Defaults in `application.properties`: DB `vehicle_service_db` at `localhost:3306`, credentials via
`${DB_USERNAME:root}` / `${DB_PASSWORD:...}` env placeholders (local default = the root user set up
for this machine). Override with env vars `DB_HOST DB_PORT DB_NAME DB_USERNAME DB_PASSWORD` — e.g.
`database/schema.sql` also creates a `vsc_user`/`vsc_pass` account if you prefer using that.

### Easiest local run

```bash
cd vehicle-service-system
./run-backend.sh     # Java 21 + `mvn spring-boot:run` in backend/ (uses the application.properties DB config)
# equivalent plain command (also verified working):
cd backend && mvn spring-boot:run
```

**Troubleshooting**
- `Access denied for user '...'@'localhost'` / `APPLICATION FAILED TO START` → the DB username/password
  in `application.properties` (or `DB_USERNAME`/`DB_PASSWORD` env) don't match your MySQL server.
  Test them directly: `mysql -h 127.0.0.1 -P 3306 -u root -p -e "SELECT 1"`.
- `Port 8080 was already in use` → a backend instance is already running (only one can run).
  Stop it with `lsof -ti :8080 | xargs kill`, then start again.
- Alternative isolated MySQL on 3307 (data in `~/.vehicle-service-mysql`):
  `./start-mysql.sh`, then `DB_PORT=3307 DB_USERNAME=vsc_user DB_PASSWORD=vsc_pass ./run-backend.sh`.
  Note: with that env, credentials must be `vsc_user` — the 3307 instance's root has no password.

### 2. Backend (Spring Boot, port 8080)

```bash
cd backend
mvn spring-boot:run           # Java 21 required
# verify: curl http://localhost:8080/api/dashboard/summary
```

### 3. Frontend (Angular, port 4200)

```bash
cd frontend
npm install                   # first time only
npm start                     # http://localhost:4200
```

> No-MySQL quick demo: `mvn spring-boot:run -Dspring-boot.run.profiles=h2` runs on in-memory H2
> (profile `application-h2.properties`). Submission/demo should use the MySQL profile above.

## REST API summary

| Resource | Endpoints |
|---|---|
| Dashboard | `GET /api/dashboard/summary` (counts, jobs/bookings by status, delayed + recent jobs, upcoming bookings, total estimate) |
| Customers | `GET/POST /api/customers`, `GET/PUT/DELETE /api/customers/{id}` (`?search=`) |
| Vehicles | `GET/POST /api/vehicles`, `GET/PUT/DELETE /api/vehicles/{id}` |
| Service bookings | `GET/POST /api/service-bookings`, `GET/PUT/DELETE /api/service-bookings/{id}` |
| Technicians | `GET/POST /api/technicians`, `GET/PUT/DELETE /api/technicians/{id}` |
| Job cards | `GET/POST /api/job-cards`, `GET/PUT/DELETE /api/job-cards/{id}` |

Import `docs/postman-collection.json` for ready-made requests (including the
duplicate-registration 409, negative-estimate 400 and delete-completed-job-card 400 cases).

## Testing (PDF §9 scenarios)

| # | Scenario | Expected | Actual |
|---|---|---|---|
| 1 | Create/read: customer → vehicle → booking → job card | persists, shown in lists + DB | **Pass** — 201 for each (CUST001, KA05AB1234, BK1001, JC1001); rows verified in MySQL, survived a backend restart |
| 2 | Update (PUT) a job card / customer | updated value persists after refresh | **Pass** — customer phone → 9876543211; estimate → 5200.00 |
| 3 | Delete permitted record; delete COMPLETED job card | record removed; completed delete rejected (400) | **Pass** — spare booking DELETE = 204, subsequent GET = 404; delete COMPLETED job card = 400 |
| 4 | Invalid input (bad email/phone, negative estimate, preferred < booking date) | 400 validation JSON, nothing saved | **Pass** — 400 with `fieldErrors` for email/phone/labourEstimate; 400 for bad dates |
| 5 | Business rules: duplicate registration, second job card for same booking, illegal status jump OPEN→COMPLETED, ON_LEAVE technician | 409 / 400 as designed | **Pass** — duplicate registration & duplicate codes = 409; second job card for booking = 409; OPEN→COMPLETED = 400; ON_LEAVE allocation = 400; OPEN→IN_PROGRESS→ON_HOLD→IN_PROGRESS→COMPLETED all 200 |
| 6 | Completed job appears in dashboard/completed counts | jobsByStatus.COMPLETED ≥ 1 | **Pass** — `/api/dashboard/summary` returned `jobsByStatus.COMPLETED: 1`, booking `CONVERTED: 1`, total estimate 5200.00 |

Verified 2026-12-15 against a real MySQL instance (`database/schema.sql` applied, backend on
`:8080` via `DB_PORT=3307` for the test instance; default config remains `localhost:3306`).
`mvn test` PASS (1 test), `npm run build` PASS (Angular 22, Bootstrap).

**Frontend (built 2026-12-16):** Angular 22 standalone app in `frontend/` — routes
`/dashboard` (jobs-by-status lane, delayed/promised-date alerts, upcoming bookings),
`/customers`, `/vehicles`, `/bookings` (incl. convert-to-job-card), `/technicians`,
`/job-cards`, `/job-cards/:id` (status flow + estimate/allocation edits). All calls go
through `src/app/services/api.service.ts`; `npm run build` PASS and every route verified
in a browser against the live backend on `:8080` (full customer → vehicle → booking →
job card → `OPEN → IN_PROGRESS → COMPLETED` walk, duplicate registration = 409,
delete-completed = 400; test rows removed afterwards).

Backend unit/context test: `cd backend && mvn test`.
Frontend production build: `cd frontend && npm run build`.

## Submission checklist (PDF §10)

- [x] Problem, objective, scope & workflow explained (above)
- [x] Angular UI: components, routing, reactive forms with field-level validation, HttpClient services, shared status/confirm components, Bootstrap styling
- [x] Spring Boot: controller → service → repository layers, DTO validation, JSON errors
- [x] MySQL schema with PK/FK/unique/check constraints + ER diagram (`docs/ER.md`)
- [x] Full CRUD for all 5 entities with documented status/deletion rules
- [x] REST APIs callable from Postman and from Angular; data persists in MySQL across restarts

Do not commit real passwords — defaults here (`vsc_pass`) are local-demo credentials; override via env vars.
