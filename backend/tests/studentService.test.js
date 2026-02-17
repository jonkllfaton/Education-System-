// Mock database before imports
jest.mock('../src/models/db', () => ({
  query: jest.fn(),
  withTransaction: jest.fn(),
}));

const { query, withTransaction } = require('../src/models/db');
const studentService = require('../src/services/studentService');

const mockStudent = {
  id: 'uuid-1',
  student_id: 'STU-2024-00001',
  first_name: 'John',
  last_name: 'Doe',
  email: 'john.doe@university.edu',
  enrollment_year: 2024,
  status: 'Active',
  gpa: 3.5,
  credits_earned: 60,
};

beforeEach(() => { jest.clearAllMocks(); });

describe('studentService.list', () => {
  it('returns paginated students with total count', async () => {
    query
      .mockResolvedValueOnce({ rows: [mockStudent] })   // data query
      .mockResolvedValueOnce({ rows: [{ count: '1' }] }); // count query

    const result = await studentService.list({ page: 1, limit: 20 });
    expect(result.students).toHaveLength(1);
    expect(result.pagination.total).toBe(1);
    expect(result.pagination.pages).toBe(1);
  });

  it('applies search filter', async () => {
    query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ count: '0' }] });

    await studentService.list({ search: 'John', page: 1 });
    const callArgs = query.mock.calls[0][0];
    expect(callArgs).toContain('ILIKE');
  });

  it('caps limit at 100', async () => {
    query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ count: '0' }] });

    await studentService.list({ limit: 500 });
    // limit passed to query should be 100
    const params = query.mock.calls[0][1];
    expect(params[params.length - 2]).toBe(100);
  });
});

describe('studentService.create', () => {
  it('creates a student successfully', async () => {
    query
      .mockResolvedValueOnce({ rows: [] })          // duplicate check
      .mockResolvedValueOnce({ rows: [{ count: '0' }] }) // count for ID gen
      .mockResolvedValueOnce({ rows: [mockStudent] }); // insert

    const result = await studentService.create({
      first_name: 'John', last_name: 'Doe',
      email: 'john@university.edu', enrollment_year: 2024,
    }, 'user-1');

    expect(result).toEqual(mockStudent);
    expect(query).toHaveBeenCalledTimes(3);
  });

  it('throws 409 on duplicate email', async () => {
    query.mockResolvedValueOnce({ rows: [{ id: 'existing', email: 'john@university.edu', student_id: 'STU-000' }] });

    await expect(
      studentService.create({ email: 'john@university.edu', first_name: 'A', last_name: 'B', enrollment_year: 2024 }, 'uid')
    ).rejects.toMatchObject({ status: 409 });
  });

  it('auto-generates student_id when not provided', async () => {
    query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ count: '42' }] })
      .mockResolvedValueOnce({ rows: [{ ...mockStudent, student_id: 'STU-2024-00043' }] });

    const result = await studentService.create({
      first_name: 'Jane', last_name: 'Smith', email: 'jane@edu.com', enrollment_year: 2024,
    }, 'uid');

    expect(result.student_id).toMatch(/^STU-2024-\d{5}$/);
  });
});

describe('studentService.update', () => {
  it('returns null for non-existent student', async () => {
    query
      .mockResolvedValueOnce({ rows: [] }) // email unique check
      .mockResolvedValueOnce({ rows: [] }); // update returns nothing

    const result = await studentService.update('non-existent-id', { status: 'Graduated' });
    expect(result).toBeNull();
  });

  it('throws 409 on email conflict', async () => {
    query.mockResolvedValueOnce({ rows: [{ id: 'other-student' }] });

    await expect(
      studentService.update('id-1', { email: 'taken@edu.com' })
    ).rejects.toMatchObject({ status: 409 });
  });

  it('throws 400 when no fields provided', async () => {
    query.mockResolvedValueOnce({ rows: [] }); // email check skipped

    await expect(
      studentService.update('id-1', {})
    ).rejects.toMatchObject({ status: 400 });
  });
});

describe('studentService.bulkImport — deduplication', () => {
  beforeEach(() => {
    // Existing records in DB
    query.mockResolvedValueOnce({
      rows: [
        { email: 'existing@edu.com', student_id: 'STU-2020-00001' }
      ]
    });
    // withTransaction executes the callback immediately
    withTransaction.mockImplementation(async (cb) => {
      const mockClient = {
        query: jest.fn().mockResolvedValue({ rows: [] }),
      };
      return cb(mockClient);
    });
  });

  it('rejects records with duplicate emails against DB', async () => {
    const records = [{ first_name: 'A', last_name: 'B', email: 'existing@edu.com', enrollment_year: 2024 }];
    const result = await studentService.bulkImport(records, 'uid');
    expect(result.duplicates).toBe(1);
    expect(result.imported).toBe(0);
  });

  it('rejects within-batch duplicates', async () => {
    const records = [
      { first_name: 'A', last_name: 'B', email: 'new1@edu.com', enrollment_year: 2024 },
      { first_name: 'C', last_name: 'D', email: 'new1@edu.com', enrollment_year: 2024 }, // same email
    ];
    const result = await studentService.bulkImport(records, 'uid');
    expect(result.imported).toBe(1);
    expect(result.duplicates).toBe(1);
  });

  it('validates required fields and counts errors', async () => {
    const records = [
      { email: 'valid@edu.com', enrollment_year: 2024 }, // missing names
      { first_name: 'A', last_name: 'B', email: 'bad-email', enrollment_year: 2024 },
    ];
    const result = await studentService.bulkImport(records, 'uid');
    expect(result.errors).toBe(2);
    expect(result.errorDetails).toHaveLength(2);
  });

  it('rejects GPA out of range', async () => {
    const records = [
      { first_name: 'A', last_name: 'B', email: 'gpa@edu.com', enrollment_year: 2024, gpa: 5.0 }
    ];
    const result = await studentService.bulkImport(records, 'uid');
    expect(result.errors).toBe(1);
    expect(result.errorDetails[0].error).toMatch(/gpa/i);
  });

  it('returns correct totals for mixed batch', async () => {
    const records = [
      { first_name: 'Good', last_name: 'One', email: 'good@edu.com', enrollment_year: 2024 },
      { first_name: 'Dupe', last_name: 'Email', email: 'existing@edu.com', enrollment_year: 2024 },
      { email: 'bad-email', enrollment_year: 2024 },
    ];
    const result = await studentService.bulkImport(records, 'uid');
    expect(result.total).toBe(3);
    expect(result.imported).toBe(1);
    expect(result.duplicates).toBe(1);
    expect(result.errors).toBe(1);
  });
});
