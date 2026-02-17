const { query, withTransaction } = require('../models/db');
const logger = require('../utils/logger');

/**
 * Build a paginated student query with filters
 */
const buildStudentQuery = (filters) => {
  const conditions = ['s.deleted_at IS NULL'];
  const params = [];
  let pi = 1;

  if (filters.search) {
    conditions.push(`(
      s.student_id ILIKE $${pi} OR
      s.email ILIKE $${pi} OR
      (s.first_name || ' ' || s.last_name) ILIKE $${pi}
    )`);
    params.push(`%${filters.search}%`);
    pi++;
  }
  if (filters.status) { conditions.push(`s.status = $${pi++}`); params.push(filters.status); }
  if (filters.program_id) { conditions.push(`s.program_id = $${pi++}`); params.push(filters.program_id); }
  if (filters.department_id) { conditions.push(`p.department_id = $${pi++}`); params.push(filters.department_id); }
  if (filters.enrollment_year) { conditions.push(`s.enrollment_year = $${pi++}`); params.push(filters.enrollment_year); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return { where, params, nextParamIndex: pi };
};

const studentService = {
  /**
   * Get paginated list of students
   */
  async list(filters = {}) {
    const { where, params, nextParamIndex: pi } = buildStudentQuery(filters);
    const sort = ['first_name','last_name','student_id','enrollment_year','gpa','created_at'].includes(filters.sort)
      ? filters.sort : 'created_at';
    const dir = filters.dir === 'asc' ? 'ASC' : 'DESC';
    const limit = Math.min(parseInt(filters.limit) || 20, 100);
    const page = Math.max(parseInt(filters.page) || 1, 1);
    const offset = (page - 1) * limit;

    const [dataRes, countRes] = await Promise.all([
      query(
        `SELECT s.id, s.student_id, s.first_name, s.last_name, s.email, s.phone,
                s.status, s.gpa, s.credits_earned, s.enrollment_year, s.graduation_year,
                s.gender, s.nationality, s.date_of_birth,
                p.name AS program_name, p.degree_type,
                d.name AS department_name, d.code AS department_code
         FROM students s
         LEFT JOIN programs p ON s.program_id = p.id
         LEFT JOIN departments d ON p.department_id = d.id
         ${where}
         ORDER BY s.${sort} ${dir}
         LIMIT $${pi} OFFSET $${pi+1}`,
        [...params, limit, offset]
      ),
      query(
        `SELECT COUNT(*) FROM students s
         LEFT JOIN programs p ON s.program_id = p.id
         ${where}`,
        params
      ),
    ]);

    const total = parseInt(countRes.rows[0].count);
    return {
      students: dataRes.rows,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  },

  /**
   * Get a single student with full details + enrollments
   */
  async getById(id) {
    const [studentRes, enrollmentsRes] = await Promise.all([
      query(
        `SELECT s.*, p.name AS program_name, p.code AS program_code, p.degree_type,
                d.name AS department_name, d.code AS department_code
         FROM students s
         LEFT JOIN programs p ON s.program_id = p.id
         LEFT JOIN departments d ON p.department_id = d.id
         WHERE s.id = $1 AND s.deleted_at IS NULL`,
        [id]
      ),
      query(
        `SELECT e.*, c.title AS course_title, c.course_code, c.credits
         FROM enrollments e
         JOIN courses c ON e.course_id = c.id
         WHERE e.student_id = $1
         ORDER BY e.semester DESC`,
        [id]
      ),
    ]);
    if (!studentRes.rows.length) return null;
    return { ...studentRes.rows[0], enrollments: enrollmentsRes.rows };
  },

  /**
   * Create student with duplicate detection
   */
  async create(data, userId) {
    // Check for exact duplicates
    const { rows: dupes } = await query(
      `SELECT id, student_id, email FROM students WHERE (email=$1 OR student_id=$2) AND deleted_at IS NULL`,
      [data.email, data.student_id]
    );
    if (dupes.length) {
      const field = dupes[0].email === data.email ? 'email' : 'student_id';
      throw Object.assign(new Error(`Duplicate ${field}`), { status: 409, field });
    }

    // Auto-generate student_id if not provided
    if (!data.student_id) {
      const year = data.enrollment_year || new Date().getFullYear();
      const { rows } = await query(
        `SELECT COUNT(*) FROM students WHERE enrollment_year=$1`, [year]
      );
      data.student_id = `STU-${year}-${String(parseInt(rows[0].count) + 1).padStart(5,'0')}`;
    }

    const { rows } = await query(
      `INSERT INTO students
         (student_id,first_name,last_name,email,phone,date_of_birth,gender,nationality,
          address,program_id,enrollment_year,graduation_year,status,gpa,credits_earned,notes,created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
       RETURNING *`,
      [data.student_id, data.first_name, data.last_name, data.email, data.phone||null,
       data.date_of_birth||null, data.gender||null, data.nationality||null,
       data.address||null, data.program_id||null, data.enrollment_year,
       data.graduation_year||null, data.status||'Active',
       data.gpa||null, data.credits_earned||0, data.notes||null, userId]
    );
    return rows[0];
  },

  /**
   * Update student record
   */
  async update(id, data) {
    // Check email uniqueness if changing
    if (data.email) {
      const { rows } = await query(
        `SELECT id FROM students WHERE email=$1 AND id!=$2 AND deleted_at IS NULL`,
        [data.email, id]
      );
      if (rows.length) throw Object.assign(new Error('Email already in use'), { status: 409 });
    }

    const fields = ['first_name','last_name','email','phone','date_of_birth','gender',
                    'nationality','address','program_id','enrollment_year','graduation_year',
                    'status','gpa','credits_earned','notes'];
    const updates = [];
    const params = [];
    let pi = 1;

    for (const f of fields) {
      if (data[f] !== undefined) {
        updates.push(`${f}=$${pi++}`);
        params.push(data[f]);
      }
    }
    if (!updates.length) throw Object.assign(new Error('No fields to update'), { status: 400 });

    params.push(id);
    const { rows } = await query(
      `UPDATE students SET ${updates.join(',')} WHERE id=$${pi} AND deleted_at IS NULL RETURNING *`,
      params
    );
    return rows[0] || null;
  },

  /**
   * Soft delete
   */
  async delete(id) {
    const { rows } = await query(
      `UPDATE students SET deleted_at=NOW() WHERE id=$1 AND deleted_at IS NULL RETURNING id`,
      [id]
    );
    return rows.length > 0;
  },

  /**
   * Bulk import with validation, deduplication, and consistency checks
   */
  async bulkImport(records, userId) {
    const results = { total: records.length, imported: 0, duplicates: 0, errors: 0, errorDetails: [] };

    // Pre-check: fetch all existing emails and student_ids in one query
    const { rows: existing } = await query(
      `SELECT email, student_id FROM students WHERE deleted_at IS NULL`
    );
    const existingEmails = new Set(existing.map(r => r.email.toLowerCase()));
    const existingIds = new Set(existing.map(r => r.student_id));

    // Track within-batch duplicates
    const batchEmails = new Set();
    const batchIds = new Set();

    await withTransaction(async (client) => {
      for (let i = 0; i < records.length; i++) {
        const rec = records[i];
        try {
          // Normalize
          rec.email = rec.email?.toLowerCase().trim();
          rec.first_name = rec.first_name?.trim();
          rec.last_name = rec.last_name?.trim();

          // Validation
          if (!rec.first_name || !rec.last_name) throw new Error('Missing name');
          if (!rec.email || !/^\S+@\S+\.\S+$/.test(rec.email)) throw new Error('Invalid email');
          if (!rec.enrollment_year || isNaN(rec.enrollment_year)) throw new Error('Invalid enrollment year');

          // Duplicate detection
          if (existingEmails.has(rec.email) || batchEmails.has(rec.email)) {
            results.duplicates++;
            results.errorDetails.push({ row: i + 1, error: `Duplicate email: ${rec.email}` });
            continue;
          }
          if (rec.student_id && (existingIds.has(rec.student_id) || batchIds.has(rec.student_id))) {
            results.duplicates++;
            results.errorDetails.push({ row: i + 1, error: `Duplicate student_id: ${rec.student_id}` });
            continue;
          }

          // Auto-generate student_id
          if (!rec.student_id) {
            const year = rec.enrollment_year;
            const count = existingIds.size + batchIds.size + results.imported;
            rec.student_id = `STU-${year}-${String(count + 1).padStart(5,'0')}`;
          }

          // GPA consistency check
          if (rec.gpa && (rec.gpa < 0 || rec.gpa > 4.0)) throw new Error('GPA out of range');

          await client.query(
            `INSERT INTO students (student_id,first_name,last_name,email,phone,enrollment_year,status,gpa,credits_earned,program_id,created_by)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
            [rec.student_id, rec.first_name, rec.last_name, rec.email,
             rec.phone||null, rec.enrollment_year, rec.status||'Active',
             rec.gpa||null, rec.credits_earned||0, rec.program_id||null, userId]
          );

          batchEmails.add(rec.email);
          batchIds.add(rec.student_id);
          results.imported++;
        } catch (err) {
          results.errors++;
          results.errorDetails.push({ row: i + 1, error: err.message });
        }
      }

      // Record import log
      await client.query(
        `INSERT INTO import_logs (user_id, total_records, imported, duplicates, errors, error_details, status, completed_at)
         VALUES ($1,$2,$3,$4,$5,$6,'completed',NOW())`,
        [userId, results.total, results.imported, results.duplicates, results.errors,
         JSON.stringify(results.errorDetails.slice(0, 100))]
      );
    });

    return results;
  },

  /**
   * Dashboard statistics
   */
  async getStats() {
    const { rows } = await query(`
      SELECT
        COUNT(*) FILTER (WHERE deleted_at IS NULL) AS total_students,
        COUNT(*) FILTER (WHERE status='Active' AND deleted_at IS NULL) AS active,
        COUNT(*) FILTER (WHERE status='Graduated' AND deleted_at IS NULL) AS graduated,
        COUNT(*) FILTER (WHERE status='Inactive' AND deleted_at IS NULL) AS inactive,
        COUNT(*) FILTER (WHERE status='Suspended' AND deleted_at IS NULL) AS suspended,
        ROUND(AVG(gpa) FILTER (WHERE gpa IS NOT NULL AND deleted_at IS NULL), 2) AS avg_gpa,
        COUNT(DISTINCT program_id) FILTER (WHERE deleted_at IS NULL) AS programs_active
      FROM students
    `);

    const [byDept, byYear, recentActivity] = await Promise.all([
      query(`
        SELECT d.name AS department, d.code, COUNT(*) AS count
        FROM students s
        JOIN programs p ON s.program_id = p.id
        JOIN departments d ON p.department_id = d.id
        WHERE s.deleted_at IS NULL AND s.status='Active'
        GROUP BY d.id, d.name, d.code
        ORDER BY count DESC
      `),
      query(`
        SELECT enrollment_year, COUNT(*) AS count
        FROM students WHERE deleted_at IS NULL
        GROUP BY enrollment_year ORDER BY enrollment_year DESC LIMIT 7
      `),
      query(`
        SELECT action, entity_type, created_at
        FROM audit_logs ORDER BY created_at DESC LIMIT 10
      `),
    ]);

    return {
      overview: rows[0],
      byDepartment: byDept.rows,
      byEnrollmentYear: byYear.rows,
      recentActivity: recentActivity.rows,
    };
  },
};

module.exports = studentService;
