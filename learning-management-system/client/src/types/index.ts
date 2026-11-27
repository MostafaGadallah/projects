export type Role = 'STUDENT' | 'INSTRUCTOR' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  updatedAt?: string;
  _count?: {
    enrollments?: number;
    courses?: number;
  };
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Lesson {
  id: string;
  title: string;
  content: string;
  order: number;
  courseId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  isPublished: boolean;
  instructorId: string;
  categoryId: string;
  createdAt: string;
  updatedAt: string;
  instructor?: Partial<User>;
  category?: Category;
  lessons?: Lesson[];
  assignments?: Assignment[];
  quizzes?: Quiz[];
  _count?: {
    lessons: number;
    enrollments: number;
  };
}

export interface Enrollment {
  id: string;
  studentId: string;
  courseId: string;
  createdAt: string;
  course?: Course;
}

export interface CourseProgress {
  courseId: string;
  totalLessons: number;
  completedLessonsCount: number;
  percentComplete: number;
  isCompleted: boolean;
  completedLessonIds: string[];
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  maxPoints: number;
  dueDate?: string;
  courseId: string;
  lessonId?: string;
  createdAt: string;
  updatedAt?: string;
  _count?: {
    submissions: number;
  };
}

export type SubmissionStatus = 'PENDING' | 'SUBMITTED' | 'GRADED';

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  content: string;
  score?: number;
  feedback?: string;
  status: SubmissionStatus;
  submittedAt: string;
  student?: Partial<User>;
  assignment?: Partial<Assignment>;
}

export interface Question {
  id: string;
  quizId: string;
  questionText: string;
  options: string[];
  correctAnswer?: string; // Hidden for students
  points: number;
}

export interface Quiz {
  id: string;
  title: string;
  description?: string;
  passingScore: number;
  courseId: string;
  lessonId?: string;
  questions?: Question[];
  _count?: {
    questions: number;
    attempts: number;
  };
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  studentId: string;
  score: number;
  maxScore: number;
  percentage: number;
  isPassed: boolean;
  submittedAnswers: Record<string, string>;
  submittedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface PlatformStats {
  totalUsers: number;
  totalStudents: number;
  totalInstructors: number;
  totalCourses: number;
  publishedCourses: number;
  totalCategories: number;
  totalEnrollments: number;
}
