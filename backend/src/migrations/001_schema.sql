-- ============================================================
-- Education System — PostgreSQL Schema
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- trigram for fuzzy search

-- ============================================================
-- USERS (admin/staff accounts)
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email       VARCHAR(255) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,
  name        VARCHAR(255) NOT NULL,
  role        VARCHAR(50)  NOT NULL DEFAULT 'staff' CHECK (role IN ('admin','staff','viewer')),
  is_active   BOOLEAN NOT NULL DEFAULT true,
  last_login  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- DEPARTMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS departments (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code        VARCHAR(20)  NOT NULL UNIQUE,
  name        VARCHAR(255) NOT NULL,
  description TEXT,
  head_name   VARCHAR(255),
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PROGRAMS (degree programs)
-- ============================================================
CREATE TABLE IF NOT EXISTS programs (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  department_id   UUID REFERENCES departments(id) ON DELETE SET NULL,
  code            VARCHAR(20)  NOT NULL UNIQUE,
  name            VARCHAR(255) NOT NULL,
  degree_type     VARCHAR(50)  NOT NULL CHECK (degree_type IN ('Bachelor','Master','PhD','Diploma','Certificate')),
  duration_years  NUMERIC(3,1) NOT NULL DEFAULT 4,
  is_active       BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- STUDENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS students (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id      VARCHAR(20)  NOT NULL UNIQUE,  -- e.g. STU-2024-00001
  first_name      VARCHAR(100) NOT NULL,
  last_name       VARCHAR(100) NOT NULL,
  email           VARCHAR(255) NOT NULL UNIQUE,
  phone           VARCHAR(30),
  date_of_birth   DATE,
  gender          VARCHAR(20)  CHECK (gender IN ('Male','Female','Non-binary','Prefer not to say')),
  nationality     VARCHAR(100),
  address         TEXT,
  program_id      UUID REFERENCES programs(id) ON DELETE SET NULL,
  enrollment_year INTEGER NOT NULL,
  graduation_year INTEGER,
  status          VARCHAR(30)  NOT NULL DEFAULT 'Active'
                    CHECK (status IN ('Active','Inactive','Graduated','Suspended','Withdrawn','Deferred')),
  gpa             NUMERIC(4,3) CHECK (gpa >= 0 AND gpa <= 4.0),
  credits_earned  INTEGER NOT NULL DEFAULT 0,
  notes           TEXT,
  created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at      TIMESTAMPTZ  -- soft delete

  -- Data quality: email format enforced at app layer
);

-- ============================================================
-- COURSES
-- ============================================================
CREATE TABLE IF NOT EXISTS courses (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_code   VARCHAR(20)  NOT NULL UNIQUE,
  title         VARCHAR(255) NOT NULL,
  description   TEXT,
  credits       INTEGER NOT NULL DEFAULT 3 CHECK (credits > 0 AND credits <= 12),
  department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- ENROLLMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS enrollments (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id    UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  course_id     UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  semester      VARCHAR(20) NOT NULL,  -- e.g. 2024-Fall
  grade         VARCHAR(5)  CHECK (grade IN ('A+','A','A-','B+','B','B-','C+','C','C-','D+','D','F','W','I')),
  grade_points  NUMERIC(4,3),
  status        VARCHAR(20) NOT NULL DEFAULT 'Enrolled'
                  CHECK (status IN ('Enrolled','Completed','Withdrawn','Failed')),
  enrolled_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, course_id, semester)
);

-- ============================================================
-- AUDIT LOG
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  action      VARCHAR(50)  NOT NULL,  -- CREATE, UPDATE, DELETE, IMPORT, LOGIN
  entity_type VARCHAR(50)  NOT NULL,  -- student, course, enrollment
  entity_id   VARCHAR(255),
  old_values  JSONB,
  new_values  JSONB,
  ip_address  VARCHAR(50),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- DATA IMPORT LOG (for bulk record processing)
-- ============================================================
CREATE TABLE IF NOT EXISTS import_logs (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  file_name       VARCHAR(255),
  total_records   INTEGER NOT NULL DEFAULT 0,
  imported        INTEGER NOT NULL DEFAULT 0,
  duplicates      INTEGER NOT NULL DEFAULT 0,
  errors          INTEGER NOT NULL DEFAULT 0,
  error_details   JSONB,
  status          VARCHAR(20) NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','processing','completed','failed')),
  started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at    TIMESTAMPTZ
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_students_student_id     ON students(student_id);
CREATE INDEX IF NOT EXISTS idx_students_email          ON students(email);
CREATE INDEX IF NOT EXISTS idx_students_program        ON students(program_id);
CREATE INDEX IF NOT EXISTS idx_students_status         ON students(status);
CREATE INDEX IF NOT EXISTS idx_students_deleted_at     ON students(deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_students_name_trgm      ON students USING gin((first_name || ' ' || last_name) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_enrollments_student     ON enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course      ON enrollments(course_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity            ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_user              ON audit_logs(user_id);

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DO $$ DECLARE t TEXT;
BEGIN FOR t IN SELECT unnest(ARRAY['users','departments','programs','students','enrollments']) LOOP
  EXECUTE format('DROP TRIGGER IF EXISTS trg_updated_at ON %I; CREATE TRIGGER trg_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION update_updated_at()', t, t);
END LOOP; END $$;
