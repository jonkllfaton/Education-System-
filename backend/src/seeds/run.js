require('dotenv').config();
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { withTransaction, pool } = require('../models/db');
const logger = require('../utils/logger');

const FIRST_NAMES = ['James','Mary','John','Patricia','Robert','Jennifer','Michael','Linda','William','Barbara',
  'David','Susan','Richard','Jessica','Joseph','Sarah','Thomas','Karen','Charles','Lisa','Christopher','Nancy',
  'Daniel','Betty','Matthew','Margaret','Anthony','Sandra','Mark','Ashley','Donald','Dorothy','Steven','Kimberly',
  'Paul','Emily','Andrew','Donna','Joshua','Michelle','Kenneth','Carol','Kevin','Amanda','Brian','Melissa',
  'George','Deborah','Timothy','Stephanie','Ronald','Rebecca','Edward','Sharon','Jason','Laura','Jeffrey','Cynthia',
  'Ryan','Kathleen','Jacob','Amy','Gary','Angela','Nicholas','Shirley','Eric','Anna','Jonathan','Brenda',
  'Stephen','Pamela','Larry','Emma','Justin','Olivia','Scott','Liam','Brandon','Noah','Benjamin','Ava','Samuel',
  'Isabella','Raymond','Sophia','Frank','Mia','Aisha','Priya','Wei','Mei','Yuki','Carlos','Maria','Luis',
  'Elena','Ahmed','Fatima','Omar','Zara','Raj','Anita','Chen','Xiao','Hiroshi','Sakura'];

const LAST_NAMES = ['Smith','Johnson','Williams','Brown','Jones','Garcia','Miller','Davis','Wilson','Moore',
  'Taylor','Anderson','Thomas','Jackson','White','Harris','Martin','Thompson','Young','Allen','King','Wright',
  'Scott','Torres','Nguyen','Hill','Flores','Green','Adams','Nelson','Baker','Hall','Rivera','Campbell',
  'Mitchell','Carter','Roberts','Turner','Phillips','Evans','Edwards','Collins','Stewart','Sanchez','Morris',
  'Rogers','Reed','Cook','Morgan','Bell','Murphy','Bailey','Cooper','Richardson','Cox','Howard','Ward',
  'Peterson','Gray','Ramirez','James','Watson','Brooks','Kelly','Sanders','Price','Bennett','Wood','Barnes',
  'Ross','Henderson','Coleman','Jenkins','Perry','Powell','Long','Patterson','Hughes','Flores','Washington',
  'Butler','Simmons','Foster','Gonzales','Bryant','Alexander','Russell','Griffin','Diaz','Hayes','Patel',
  'Kumar','Singh','Khan','Ali','Chen','Zhang','Liu','Wang','Li','Kim','Park','Lee'];

const DEPARTMENTS = [
  { id: uuidv4(), code: 'CS', name: 'Computer Science', head_name: 'Dr. Alan Turing' },
  { id: uuidv4(), code: 'MATH', name: 'Mathematics', head_name: 'Dr. Emmy Noether' },
  { id: uuidv4(), code: 'ENG', name: 'Engineering', head_name: 'Dr. Nikola Tesla' },
  { id: uuidv4(), code: 'BUS', name: 'Business Administration', head_name: 'Dr. Peter Drucker' },
  { id: uuidv4(), code: 'MED', name: 'Medicine & Health Sciences', head_name: 'Dr. Marie Curie' },
  { id: uuidv4(), code: 'LIT', name: 'Literature & Humanities', head_name: 'Dr. Virginia Woolf' },
  { id: uuidv4(), code: 'SCI', name: 'Natural Sciences', head_name: 'Dr. Carl Sagan' },
];

const PROGRAMS = [];
const PROGRAM_TEMPLATES = [
  { code: 'CS-BS', name: 'B.S. Computer Science', degree_type: 'Bachelor', dept: 'CS', duration: 4 },
  { code: 'CS-MS', name: 'M.S. Computer Science', degree_type: 'Master', dept: 'CS', duration: 2 },
  { code: 'CS-PHD', name: 'Ph.D. Computer Science', degree_type: 'PhD', dept: 'CS', duration: 5 },
  { code: 'SE-BS', name: 'B.S. Software Engineering', degree_type: 'Bachelor', dept: 'CS', duration: 4 },
  { code: 'MATH-BS', name: 'B.S. Mathematics', degree_type: 'Bachelor', dept: 'MATH', duration: 4 },
  { code: 'MATH-MS', name: 'M.S. Applied Mathematics', degree_type: 'Master', dept: 'MATH', duration: 2 },
  { code: 'EE-BS', name: 'B.S. Electrical Engineering', degree_type: 'Bachelor', dept: 'ENG', duration: 4 },
  { code: 'ME-BS', name: 'B.S. Mechanical Engineering', degree_type: 'Bachelor', dept: 'ENG', duration: 4 },
  { code: 'BUS-BS', name: 'B.S. Business Administration', degree_type: 'Bachelor', dept: 'BUS', duration: 4 },
  { code: 'MBA', name: 'Master of Business Administration', degree_type: 'Master', dept: 'BUS', duration: 2 },
  { code: 'NURS-BS', name: 'B.S. Nursing', degree_type: 'Bachelor', dept: 'MED', duration: 4 },
  { code: 'ENG-BA', name: 'B.A. English Literature', degree_type: 'Bachelor', dept: 'LIT', duration: 4 },
  { code: 'BIO-BS', name: 'B.S. Biology', degree_type: 'Bachelor', dept: 'SCI', duration: 4 },
  { code: 'CHEM-BS', name: 'B.S. Chemistry', degree_type: 'Bachelor', dept: 'SCI', duration: 4 },
];

for (const t of PROGRAM_TEMPLATES) {
  const dept = DEPARTMENTS.find(d => d.code === t.dept);
  PROGRAMS.push({ id: uuidv4(), department_id: dept.id, code: t.code, name: t.name, degree_type: t.degree_type, duration_years: t.duration });
}

const STATUSES = ['Active','Active','Active','Active','Active','Active','Graduated','Graduated','Inactive','Suspended','Withdrawn'];
const GENDERS = ['Male','Female','Female','Male','Non-binary','Prefer not to say'];
const NATIONALITIES = ['American','Canadian','British','Indian','Chinese','Nigerian','Brazilian','Mexican','Australian','German','French','Japanese','Korean','Pakistani','Bangladeshi','Egyptian','Ethiopian','South African','Argentine','Spanish'];

const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randFloat = (min, max, dec=3) => parseFloat((Math.random() * (max - min) + min).toFixed(dec));

function generateStudentId(index) {
  const year = randInt(2018, 2024);
  return `STU-${year}-${String(index).padStart(5, '0')}`;
}

function generateEmail(firstName, lastName, index) {
  const domain = rand(['university.edu', 'edu.ac', 'student.edu', 'campus.edu']);
  const base = `${firstName.toLowerCase()}.${lastName.toLowerCase()}`;
  return `${base}${index}@${domain}`;
}

async function seed() {
  const adminId = uuidv4();
  try {
    await withTransaction(async (client) => {
      // Clear existing data (dev only)
      await client.query('TRUNCATE import_logs, audit_logs, enrollments, students, programs, departments, users RESTART IDENTITY CASCADE');

      // Users
      const passwordHash = await bcrypt.hash('admin123', 12);
      const staffHash = await bcrypt.hash('staff123', 12);

      await client.query(
        `INSERT INTO users (id, email, password, name, role) VALUES
          ($1, 'admin@university.edu', $2, 'System Admin', 'admin'),
          ($3, 'staff@university.edu', $4, 'Jane Staff', 'staff'),
          ($5, 'viewer@university.edu', $6, 'View Only', 'viewer')`,
        [adminId, passwordHash, uuidv4(), staffHash, uuidv4(), staffHash]
      );
      logger.info('✅ Users seeded');

      // Departments
      for (const dept of DEPARTMENTS) {
        await client.query(
          `INSERT INTO departments (id, code, name, head_name) VALUES ($1,$2,$3,$4)`,
          [dept.id, dept.code, dept.name, dept.head_name]
        );
      }
      logger.info('✅ Departments seeded');

      // Programs
      for (const prog of PROGRAMS) {
        await client.query(
          `INSERT INTO programs (id, department_id, code, name, degree_type, duration_years) VALUES ($1,$2,$3,$4,$5,$6)`,
          [prog.id, prog.department_id, prog.code, prog.name, prog.degree_type, prog.duration_years]
        );
      }
      logger.info('✅ Programs seeded');

      // Students — 1,500 records
      const TOTAL = 1500;
      const BATCH = 100;
      let seeded = 0;

      for (let batch = 0; batch < Math.ceil(TOTAL / BATCH); batch++) {
        const values = [];
        const params = [];
        let pi = 1;

        for (let i = 0; i < BATCH && seeded < TOTAL; i++, seeded++) {
          const idx = seeded + 1;
          const firstName = rand(FIRST_NAMES);
          const lastName = rand(LAST_NAMES);
          const program = rand(PROGRAMS);
          const status = rand(STATUSES);
          const enrollYear = randInt(2018, 2024);
          const gpa = status === 'Active' ? randFloat(1.5, 4.0) : (status === 'Graduated' ? randFloat(2.5, 4.0) : null);
          const credits = status === 'Graduated' ? randInt(120, 135) : randInt(0, 110);

          params.push(
            uuidv4(), generateStudentId(idx), firstName, lastName,
            generateEmail(firstName, lastName, idx),
            `+1${randInt(2000000000, 9999999999)}`,
            `${randInt(1970,2005)}-${String(randInt(1,12)).padStart(2,'0')}-${String(randInt(1,28)).padStart(2,'0')}`,
            rand(GENDERS), rand(NATIONALITIES),
            program.id, enrollYear,
            status === 'Graduated' ? enrollYear + program.duration_years : null,
            status, gpa, credits, adminId
          );
          values.push(`($${pi},$${pi+1},$${pi+2},$${pi+3},$${pi+4},$${pi+5},$${pi+6},$${pi+7},$${pi+8},$${pi+9},$${pi+10},$${pi+11},$${pi+12},$${pi+13},$${pi+14},$${pi+15})`);
          pi += 16;
        }

        await client.query(
          `INSERT INTO students (id,student_id,first_name,last_name,email,phone,date_of_birth,gender,nationality,program_id,enrollment_year,graduation_year,status,gpa,credits_earned,created_by) VALUES ${values.join(',')}`,
          params
        );
        logger.info(`Seeded batch ${batch+1}: ${seeded}/${TOTAL} students`);
      }

      // Import log record showing prior bulk import
      await client.query(
        `INSERT INTO import_logs (user_id, file_name, total_records, imported, duplicates, errors, status, completed_at)
         VALUES ($1, 'initial_import_2024.csv', 1600, 1500, 73, 27, 'completed', NOW())`,
        [adminId]
      );

      logger.info(`✅ ${TOTAL} students seeded`);
    });

    logger.info('🎓 Seed complete!');
    logger.info('  Admin: admin@university.edu / admin123');
    logger.info('  Staff: staff@university.edu / staff123');
  } catch (err) {
    logger.error('Seed failed:', err);
    process.exit(1);
  } finally {
    pool.end();
  }
}

seed();
