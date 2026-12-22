import { request } from './client';
import type {
  AuditEntry,
  ClassSummary,
  ContentItem,
  ContentType,
  Invoice,
  InvoiceDetail,
  Me,
  Permission,
  Role,
  Building,
  BusSubscription,
  Fee,
  FeeTarget,
  Session,
  SessionRoster,
  Stats,
  StudentAttendanceHistoryRow,
  StudentAttendanceStatus,
  StudentDetail,
  StudentSummary,
  UserSummary
} from './types';

type Query = Record<string, string | number | boolean | undefined | null>;

function qs(params: Query = {}) {
  const parts = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<{ token: string; expires_in: string; user: { id: number; role: string; full_name: string; email: string } }>(
        '/auth/login',
        { method: 'POST', body: { email, password } }
      ),
    me: () => request<Me>('/auth/me'),
    changePassword: (current_password: string, new_password: string) =>
      request<{ password_changed: boolean }>('/auth/change-password', {
        method: 'POST',
        body: { current_password, new_password }
      })
  },

  content: {
    list: (params: { class_id?: number; subject_id?: number; type?: ContentType; search?: string } = {}) =>
      request<{ items: ContentItem[]; total: number }>(`/content${qs(params)}`),
    get: (id: number) => request<ContentItem>(`/content/${id}`),
    create: (body: {
      title: string;
      type: ContentType;
      url: string;
      class_id: number;
      subject_id?: number | null;
      description?: string;
      is_published?: boolean;
    }) => request<ContentItem>('/content', { method: 'POST', body }),
    update: (
      id: number,
      body: Partial<{ title: string; type: ContentType; url: string; description: string; is_published: boolean }>
    ) => request<ContentItem>(`/content/${id}`, { method: 'PATCH', body }),
    remove: (id: number) => request<{ deleted: boolean }>(`/content/${id}`, { method: 'DELETE' })
  },

  classes: {
    list: () => request<ClassSummary[]>('/classes'),
    get: (id: number) => request<ClassSummary>(`/classes/${id}`),
    students: (id: number) =>
      request<{ student_id: number; full_name: string; student_code: string; status: string }[]>(
        `/classes/${id}/students`
      ),
    enrol: (id: number, student_id: number) =>
      request<unknown>(`/classes/${id}/enrollments`, { method: 'POST', body: { student_id } }),
    assignSubject: (id: number, body: { subject_id: number; teacher_id?: number; periods_per_week?: number }) =>
      request<ClassSummary>(`/classes/${id}/subjects`, { method: 'POST', body })
  },

  students: {
    list: (params: { class_id?: number; search?: string; limit?: number } = {}) =>
      request<{ students: StudentSummary[]; total: number }>(`/students${qs(params)}`),
    get: (id: number) => request<StudentDetail>(`/students/${id}`)
  },

  teachers: {
    list: () =>
      request<{ teacher_id: number; full_name: string; employee_code: string; specialization: string | null }[]>(
        '/teachers'
      )
  },

  subjects: {
    list: () => request<{ id: number; name: string; code: string }[]>('/subjects')
  },

  me: {
    children: () =>
      request<
        {
          student_id: number;
          full_name: string;
          student_code: string;
          relationship: string;
          class_name: string | null;
          class_id: number | null;
        }[]
      >('/me/children'),
    classes: () => request<{ role: string; classes: { id: number; name: string; status?: string }[] }>('/me/classes')
  },

  attendance: {
    sessions: (params: { date?: string; from?: string; to?: string; teacher_id?: number } = {}) =>
      request<Session[]>(`/attendance/sessions${qs(params)}`),
    session: (id: number) => request<Session>(`/attendance/sessions/${id}`),
    createSession: (body: {
      teacher_id: number;
      class_id?: number;
      session_date: string;
      opens_at: string;
      closes_at: string;
      label?: string;
    }) => request<Session>('/attendance/sessions', { method: 'POST', body }),
    roster: (id: number) => request<SessionRoster>(`/attendance/sessions/${id}/students`),
    markStudents: (
      id: number,
      records: { student_id: number; status: StudentAttendanceStatus; minutes_late?: number; note?: string }[]
    ) => request<SessionRoster>(`/attendance/sessions/${id}/students`, { method: 'PUT', body: { records } }),
    markStudent: (
      id: number,
      studentId: number,
      body: { status: StudentAttendanceStatus; minutes_late?: number; note?: string }
    ) => request<SessionRoster>(`/attendance/sessions/${id}/students/${studentId}`, { method: 'PUT', body }),
    studentAttendance: (studentId: number, params: { from?: string; to?: string } = {}) =>
      request<StudentAttendanceHistoryRow[]>(`/attendance/students/${studentId}/attendance${qs(params)}`),
    checkIn: (id: number, latitude: number, longitude: number) =>
      request<Session>(`/attendance/sessions/${id}/check-in`, { method: 'POST', body: { latitude, longitude } }),
    checkOut: (id: number, latitude: number, longitude: number) =>
      request<Session>(`/attendance/sessions/${id}/check-out`, { method: 'POST', body: { latitude, longitude } }),
    mine: () => request<Session[]>('/attendance/me'),
    summary: () =>
      request<{ teacher: string; sessions: number; on_time: number; late: number; missing: number }[]>(
        '/attendance/summary'
      )
  },

  finance: {
    invoices: (params: { student_id?: number; status?: string; overdue?: boolean } = {}) =>
      request<{ invoices: Invoice[]; total: number }>(`/finance/invoices${qs(params)}`),
    invoice: (id: number) => request<InvoiceDetail>(`/finance/invoices/${id}`),
    createInvoice: (body: { student_id: number; title: string; amount_cents: number; due_date: string }) =>
      request<InvoiceDetail>('/finance/invoices', { method: 'POST', body }),
    pay: (id: number, body: { amount_cents: number; method: string; reference?: string }) =>
      request<InvoiceDetail>(`/finance/invoices/${id}/payments`, { method: 'POST', body }),
    summary: () =>
      request<{ invoices: number; billed: number; collected: number; outstanding: number }>('/finance/summary')
  },

  users: {
    list: (params: { role?: string; search?: string; is_active?: boolean } = {}) =>
      request<{ users: UserSummary[]; total: number }>(`/users${qs(params)}`),
    get: (id: number) => request<{ user: UserSummary; profile: any }>(`/users/${id}`),
    create: (body: Record<string, unknown>) => request<{ user: UserSummary }>('/users', { method: 'POST', body }),
    update: (id: number, body: Record<string, unknown>) =>
      request<{ user: UserSummary }>(`/users/${id}`, { method: 'PATCH', body }),
    resetPassword: (id: number, password: string) =>
      request<{ password_reset: boolean }>(`/users/${id}/password`, { method: 'POST', body: { password } }),
    activate: (id: number) => request<unknown>(`/users/${id}/activate`, { method: 'POST' }),
    deactivate: (id: number) => request<unknown>(`/users/${id}/deactivate`, { method: 'POST' }),
    setAssignments: (id: number, class_ids: number[]) =>
      request<{ user: UserSummary; profile: { classes: { id: number; name: string }[] } }>(
        `/users/${id}/assignments`,
        { method: 'PUT', body: { class_ids } }
      )
  },

  settings: {
    building: () => request<Building | null>('/settings/building'),
    saveBuilding: (body: { name?: string; latitude: number; longitude: number; radius_meters?: number }) =>
      request<Building>('/settings/building', { method: 'PUT', body })
  },

  roles: {
    list: () => request<Role[]>('/roles'),
    permissions: () => request<Permission[]>('/roles/permissions'),
    create: (body: { key: string; name: string; scope: string; permissions: string[] }) =>
      request<Role>('/roles', { method: 'POST', body }),
    setPermissions: (id: number, permissions: string[]) =>
      request<Role>(`/roles/${id}/permissions`, { method: 'PUT', body: { permissions } })
  },

  fees: {
    list: (params: { year_id?: number; target_kind?: FeeTarget } = {}) => request<Fee[]>(`/fees${qs(params)}`),
    get: (id: number) => request<Fee>(`/fees/${id}`),
    create: (body: {
      title: string;
      amount_cents: number;
      due_date: string;
      target_kind: FeeTarget;
      target_grade?: number;
      student_ids?: number[];
    }) => request<Fee>('/fees', { method: 'POST', body }),
    generate: (id: number) =>
      request<{ fee_id: number; created: number; skipped: number; students: number }>(`/fees/${id}/generate`, {
        method: 'POST'
      }),
    adjustments: (id: number) => request<any[]>(`/fees/${id}/adjustments`),
    addAdjustment: (
      id: number,
      body: { student_id: number; kind: 'amount' | 'percent'; value: number; reason?: string }
    ) => request<any>(`/fees/${id}/adjustments`, { method: 'POST', body })
  },
  bus: {
    list: () => request<BusSubscription[]>('/bus'),
    upsert: (body: { student_id: number; amount_cents: number; starts_on: string }) =>
      request<BusSubscription>('/bus', { method: 'POST', body }),
    remove: (studentId: number) => request<{ student_id: number }>(`/bus/${studentId}`, { method: 'DELETE' })
  },
  admin: {
    stats: () => request<Stats>('/admin/stats'),
    audit: (params: { limit?: number } = {}) => request<{ logs: AuditEntry[] }>(`/admin/audit-logs${qs(params)}`)
  }
};
