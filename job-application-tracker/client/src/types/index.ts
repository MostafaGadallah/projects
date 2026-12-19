export type ApplicationStatus =
  | "SAVED"
  | "APPLIED"
  | "SCREENING"
  | "INTERVIEW"
  | "TECHNICAL"
  | "OFFER"
  | "REJECTED"
  | "WITHDRAWN";

export type InterviewType = "PHONE" | "VIDEO" | "ONSITE" | "TECHNICAL" | "HR" | "OTHER";
export type InterviewStatus = "SCHEDULED" | "COMPLETED" | "CANCELLED" | "RESCHEDULED";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type TaskStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
export type ReminderStatus = "PENDING" | "DISMISSED" | "COMPLETED";

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface Company {
  id: string;
  userId: string;
  name: string;
  website?: string | null;
  industry?: string | null;
  location?: string | null;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: {
    jobApplications: number;
  };
}

export interface JobApplication {
  id: string;
  userId: string;
  companyId: string;
  positionTitle: string;
  jobUrl?: string | null;
  status: ApplicationStatus;
  location?: string | null;
  employmentType?: string | null;
  salary?: string | null;
  appliedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  company: Company;
  interviews?: Interview[];
  contacts?: Contact[];
  notes?: Note[];
  tasks?: Task[];
  reminders?: Reminder[];
  activityLogs?: ActivityLog[];
  _count?: {
    interviews: number;
    tasks: number;
    notes: number;
  };
}

export interface Interview {
  id: string;
  applicationId: string;
  type: InterviewType;
  scheduledAt: string;
  duration?: number | null;
  location?: string | null;
  meetingUrl?: string | null;
  notesText?: string | null;
  status: InterviewStatus;
  createdAt: string;
  updatedAt: string;
  application?: JobApplication;
}

export interface Contact {
  id: string;
  userId: string;
  companyId?: string | null;
  applicationId?: string | null;
  name: string;
  email?: string | null;
  phone?: string | null;
  jobTitle?: string | null;
  linkedinUrl?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  company?: Company;
  application?: JobApplication;
}

export interface Note {
  id: string;
  userId: string;
  applicationId?: string | null;
  companyId?: string | null;
  interviewId?: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  userId: string;
  applicationId?: string | null;
  title: string;
  description?: string | null;
  dueDate?: string | null;
  completedAt?: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
  application?: JobApplication;
}

export interface Reminder {
  id: string;
  userId: string;
  applicationId?: string | null;
  title: string;
  remindAt: string;
  status: ReminderStatus;
  createdAt: string;
  updatedAt: string;
  application?: JobApplication;
}

export interface ActivityLog {
  id: string;
  userId: string;
  applicationId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: any;
  createdAt: string;
  application?: {
    id: string;
    positionTitle: string;
    company: { name: string };
  };
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  meta: PaginationMeta;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface AnalyticsSummary {
  totals: {
    applications: number;
    companies: number;
    activeApplications: number;
  };
  byStatus: Record<ApplicationStatus, number>;
  rates: {
    responseRate: number;
    offerRate: number;
  };
  workload: {
    upcomingInterviews: number;
    openTasks: number;
    overdueTasks: number;
    pendingReminders: number;
  };
}
