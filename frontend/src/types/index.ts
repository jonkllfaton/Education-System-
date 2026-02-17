// ===== Auth =====
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'staff' | 'viewer';
}

export interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
}

// ===== Student =====
export type StudentStatus = 'Active' | 'Inactive' | 'Graduated' | 'Suspended' | 'Withdrawn' | 'Deferred';
export type Gender = 'Male' | 'Female' | 'Non-binary' | 'Prefer not to say';
export type DegreeType = 'Bachelor' | 'Master' | 'PhD' | 'Diploma' | 'Certificate';

export interface Student {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  date_of_birth?: string;
  gender?: Gender;
  nationality?: string;
  address?: string;
  program_id?: string;
  program_name?: string;
  degree_type?: DegreeType;
  department_name?: string;
  department_code?: string;
  enrollment_year: number;
  graduation_year?: number;
  status: StudentStatus;
  gpa?: number;
  credits_earned: number;
  notes?: string;
  created_at: string;
  updated_at: string;
  enrollments?: Enrollment[];
}

export interface StudentFormData {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  date_of_birth?: string;
  gender?: Gender;
  nationality?: string;
  program_id?: string;
  enrollment_year: number;
  status: StudentStatus;
  gpa?: number;
  credits_earned?: number;
  notes?: string;
}

// ===== Department & Program =====
export interface Department {
  id: string;
  code: string;
  name: string;
  head_name?: string;
  active_students?: number;
}

export interface Program {
  id: string;
  code: string;
  name: string;
  degree_type: DegreeType;
  duration_years: number;
  department_name: string;
  department_code: string;
  total_students?: number;
}

// ===== Enrollment =====
export interface Enrollment {
  id: string;
  course_id: string;
  course_title: string;
  course_code: string;
  credits: number;
  semester: string;
  grade?: string;
  status: string;
}

// ===== API Responses =====
export interface PaginatedResponse<T> {
  students: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface ImportResult {
  total: number;
  imported: number;
  duplicates: number;
  errors: number;
  errorDetails: { row: number; error: string }[];
}

// ===== Stats =====
export interface DashboardStats {
  overview: {
    total_students: number;
    active: number;
    graduated: number;
    inactive: number;
    suspended: number;
    avg_gpa: number;
    programs_active: number;
  };
  byDepartment: { department: string; code: string; count: number }[];
  byEnrollmentYear: { enrollment_year: number; count: number }[];
  recentActivity: { action: string; entity_type: string; created_at: string }[];
}

// ===== Filters =====
export interface StudentFilters {
  search?: string;
  status?: StudentStatus | '';
  program_id?: string;
  department_id?: string;
  enrollment_year?: number | '';
  sort?: string;
  dir?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}
