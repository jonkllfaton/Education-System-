# 🎓 EduSystem — Student Records Management Platform

A production-grade education data management system processing **1,500+ student records** with validated bulk import, data deduplication, role-based access control, and a full audit trail.

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + **TypeScript**, React Router v6 |
| Backend | **Node.js + Express.js** |
| Database | **PostgreSQL** with optimized indexes + trigram search |
| Auth | JWT (8h) + role-based access (admin/staff/viewer) |
| Testing | Jest + Supertest |
| DevOps | **Docker**, Docker Compose, GitHub Actions CI/CD |

---

## 🚀 Quick Start

### Option A — Docker Compose (recommended)
```bash
cp backend/.env.example backend/.env
docker-compose up --build
# Automatically: migrates DB → seeds 1,500 students → starts servers
```
- Frontend: http://localhost:3000
- API: http://localhost:4000/api

### Option B — Local Development
```bash
# 1. Start PostgreSQL (requires psql running locally)

# 2. Backend
cd backend
cp .env.example .env   # edit DB credentials
npm install
npm run migrate        # run SQL migrations
npm run seed           # seed 1,500 students + users
npm run dev            # http://localhost:4000

# 3. Frontend
cd frontend
npm install
npm start              # http://localhost:3000
```

---

## 👤 Demo Credentials

| Role | Email | Password | Permissions |
|---|---|---|---|
| Admin | `admin@university.edu` | `admin123` | Full access + audit log |
| Staff | `staff@university.edu` | `staff123` | View + create + edit |
| Viewer | `viewer@university.edu` | `staff123` | Read-only |

---

## 📁 Project Structure

```
edu-system/
├── backend/
│   └── src/
│       ├── models/          # PostgreSQL pool + query helper
│       ├── migrations/      # SQL schema (UUID, indexes, triggers)
│       ├── seeds/           # 1,500 realistic student records
│       ├── controllers/     # Request handlers
│       ├── services/        # Business logic + deduplication
│       ├── routes/          # Express routers
│       ├── middleware/       # JWT auth, audit logging, validation
│       ├── validators/      # express-validator rules
│       └── utils/           # Winston logger
│   └── tests/               # Jest test suites
│
├── frontend/
│   └── src/
│       ├── types/           # TypeScript interfaces
│       ├── context/         # AuthContext
│       ├── utils/           # Axios API client
│       ├── components/      # Sidebar, layout
│       └── pages/           # All route pages
│
├── docker-compose.yml
└── .github/workflows/ci.yml
```

---

## ✨ Key Features

### 📊 Student Records Management
- **1,500 seeded records** across 14 programs, 7 departments
- Full CRUD with soft-delete
- Advanced filtering: search, status, program, department, enrollment year
- Sortable paginated table (25/page)
- Student detail view with enrollment history

### 🔍 Data Validation & Deduplication
The `studentService.bulkImport()` pipeline:
1. **Pre-flight check** — loads all existing emails/IDs in one query
2. **Duplicate detection** — cross-references against DB AND within the batch
3. **Field validation** — email format, GPA range (0–4.0), required fields
4. **Data normalization** — lowercase email, trimmed names
5. **Auto ID generation** — `STU-{year}-{seq}` if not provided
6. **Transaction safety** — all-or-nothing per batch with error rollback
7. **Audit logging** — every import logged with full statistics

### 🔐 REST API with Auth
| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/auth/login` | Public | JWT login |
| GET | `/api/auth/me` | Any | Current user |
| GET | `/api/students` | Any auth | Paginated + filtered list |
| POST | `/api/students` | Admin/Staff | Create student |
| PUT | `/api/students/:id` | Admin/Staff | Update student |
| DELETE | `/api/students/:id` | Admin only | Soft delete |
| POST | `/api/students/bulk-import` | Admin/Staff | Bulk import |
| GET | `/api/students/stats` | Any auth | Dashboard statistics |
| GET | `/api/departments` | Any auth | Department list |
| GET | `/api/programs` | Any auth | Program list |
| GET | `/api/audit-logs` | Admin only | Full audit trail |

### 🛡️ Admin Dashboard
- Live stats: total, active, graduated, avg GPA
- Department enrollment breakdown (bar charts)
- Year-over-year enrollment trends
- Status distribution
- Recent system activity feed

---

## 🧪 Testing

```bash
cd backend && npm test
# Test suites: studentService (list, create, update, bulk import)
# Covers: deduplication, validation, pagination limits, edge cases
```

---

## 🗄️ Database Schema

Key tables:
- `users` — auth accounts with roles
- `departments` + `programs` — academic structure  
- `students` — 1,500+ records, soft-delete, GPA constraint
- `enrollments` — course grades with unique constraint per student/course/semester
- `audit_logs` — full JSON diff for every mutation
- `import_logs` — bulk operation history with error details

Performance indexes:
- `gin` trigram index on student names for fuzzy search
- Composite indexes on `status`, `program_id`, `deleted_at`
- `updated_at` auto-trigger on all mutable tables

---

## 🐳 Docker & CI/CD

- `docker-compose up` spins up Postgres + backend + nginx-served frontend
- **GitHub Actions** pipeline: test → TypeScript check → build → push Docker images
- Health check endpoint: `GET /api/health`
