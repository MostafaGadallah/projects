export type Scope = 'all' | 'classes' | 'self' | 'children' | 'assigned';

export type Access = {
  role: string;
  role_name: string;
  scope: Scope;
  permissions: string[];
};

export type AccountUser = {
  id: number;
  role: string;
  role_name: string;
  role_scope: Scope;
  full_name: string;
  email: string;
  phone: string | null;
  is_active: boolean;
  created_at: string;
};

export type Me = {
  user: AccountUser;
  profile: any;
  access: Access;
};

export type ClassSubject = {
  id: number;
  subject_id: number;
  subject: string;
  code: string;
  teacher_id: number | null;
  teacher: string | null;
  periods_per_week: number;
};

export type ClassSummary = {
  id: number;
  name: string;
  grade_level: number;
  room: string | null;
  capacity: number;
  academic_year: string;
  homeroom_teacher_id: number | null;
  homeroom_teacher: string | null;
  student_count: number;
  subjects?: ClassSubject[];
};

export type StudentSummary = {
  student_id: number;
  user_id: number;
  full_name: string;
  email: string;
  phone?: string | null;
  student_code: string;
  date_of_birth?: string | null;
  grade_level: number | null;
  class_name: string | null;
  class_id: number | null;
};

export type StudentDetail = StudentSummary & {
  classes: { id: number; name: string; grade_level: number; room: string | null; status: string; subjects: string | null }[];
  guardians?: { parent_id: number; full_name: string; email: string; phone: string | null; relationship: string; is_primary_contact: boolean }[];
};

export type ContentType = 'video' | 'document' | 'link' | 'assignment';

export type ContentItem = {
  id: number;
  title: string;
  description: string | null;
  type: ContentType;
  url: string;
  provider: string | null;
  class_id: number;
  class: string;
  subject_id: number | null;
  subject: string | null;
  created_by: number | null;
  created_by_name: string | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

export type Session = {
  id: number;
  teacher_id: number;
  teacher: string;
  employee_code: string;
  session_date: string;
  opens_at: string;
  closes_at: string;
  label: string | null;
  attendance_id: number | null;
  check_in_at: string | null;
  check_out_at: string | null;
  status: string | null;
  minutes_late: number | null;
  check_in_distance_m: number | null;
  check_out_distance_m: number | null;
  class_id: number | null;
  class_name: string | null;
  students_recorded: number;
  class_size: number;
};

export type StudentAttendanceStatus = 'present' | 'late' | 'absent' | 'excused';

// What the teacher saw in the room, one row per student in the class.
export type StudentAttendanceRow = {
  student_id: number;
  full_name: string;
  student_code: string;
  status: StudentAttendanceStatus | null;
  minutes_late: number | null;
  note: string | null;
  recorded_at: string | null;
  recorded_by: string | null;
};

// One recorded day for one student, as the office and the family read it.
// `counts` is the calendar's answer: a closed day or a weekend never becomes an
// absence, whatever the session row says.
export type StudentAttendanceHistoryRow = {
  session_id: number;
  status: StudentAttendanceStatus;
  minutes_late: number | null;
  note: string | null;
  recorded_at: string | null;
  session_date: string;
  opens_at: string;
  closes_at: string;
  label: string | null;
  class_name: string | null;
  counts: boolean;
};

export type SessionRoster = {
  session: Session;
  class_name: string | null;
  class_size: number;
  recorded: number;
  students: StudentAttendanceRow[];
};

// One building, set once by the admin office. Every check-in is measured
// against this point.
export type Building = {
  name: string | null;
  latitude: number;
  longitude: number;
  radius_meters: number;
  set_at: string;
  set_by: number | null;
};

export type InvoiceStatus = 'unpaid' | 'partial' | 'paid' | 'void';

export type Invoice = {
  id: number;
  student_id: number;
  student: string;
  student_code: string;
  title: string;
  amount_cents: number;
  base_amount_cents: number | null;
  fee_id: number | null;
  currency: string;
  due_date: string;
  status: InvoiceStatus;
  paid_cents: number;
  balance_cents: number;
  amount: number;
  paid: number;
  balance: number;
  created_at: string;
};

export type Payment = {
  id: number;
  amount_cents: number;
  amount: number;
  method: string;
  paid_at: string;
  reference: string | null;
  recorded_by: string | null;
};

export type InvoiceDetail = Invoice & { payments: Payment[] };

export type UserSummary = {
  id: number;
  role: string;
  role_name: string;
  role_scope: Scope;
  full_name: string;
  email: string;
  phone: string | null;
  is_active: boolean;
  created_at: string;
};

export type Role = {
  id: number;
  key: string;
  name: string;
  description: string | null;
  scope: Scope;
  is_system: boolean;
  user_count: number;
  permissions: string[];
};

export type Permission = { id: number; key: string; description: string | null };

export type Stats = {
  users: { role: string; count: number }[];
  students: number;
  teachers: number;
  parents: number;
  classes: number;
  subjects: number;
  content_items: number;
  attendance_sessions_today: number;
  outstanding_fees: number;
};

export type AuditEntry = {
  id: number;
  actor_user_id: number | null;
  actor: string | null;
  action: string;
  entity: string | null;
  entity_id: number | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

export type Paged<T, K extends string> = Record<K, T[]> & { total: number; limit: number; offset: number };

export type FeeTarget = 'grade' | 'bus' | 'list';

// A fee is the rule that creates invoices: it targets a grade, the bus roster
// or a named list, and carries how many bills it has produced so far.
export type Fee = {
  id: number;
  academic_year_id: number;
  title: string;
  amount_cents: number;
  currency: string;
  due_date: string;
  target_kind: FeeTarget;
  target_grade: number | null;
  is_active: number;
  created_at: string;
  invoice_count: number;
  unpaid_count: number;
  paid_count: number;
};

export type BusSubscription = {
  id: number;
  student_id: number;
  student: string;
  student_code: string;
  class_name: string | null;
  amount_cents: number;
  starts_on: string;
  is_active: number;
};
