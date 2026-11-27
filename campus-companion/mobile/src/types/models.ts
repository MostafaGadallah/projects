export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  university?: string;
  major?: string;
  yearOfStudy?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  instructor?: string;
  location?: string;
  color?: string;
  credits?: number;
}

export interface Assignment {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  dueDate: string;
  isCompleted: boolean;
  priority: 'low' | 'medium' | 'high';
}

export interface Exam {
  id: string;
  courseId: string;
  title: string;
  location?: string;
  examDate: string;
  durationMinutes?: number;
}

export interface ScheduleItem {
  id: string;
  courseId?: string;
  title: string;
  dayOfWeek: number; // 0 = Sunday, 1 = Monday, etc.
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  location?: string;
}

export interface Note {
  id: string;
  courseId?: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  type: 'assignment' | 'exam' | 'schedule' | 'general';
}
