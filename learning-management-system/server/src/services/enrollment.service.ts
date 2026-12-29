import { EnrollmentRepository } from '../repositories/enrollment.repository';
import { CourseRepository } from '../repositories/course.repository';
import { ConflictError, ForbiddenError, NotFoundError } from '../utils/appError';
import { AuthenticatedUser } from '../types';
import { isUniqueViolation } from '../utils/prismaErrors';

export class EnrollmentService {
  private enrollmentRepository: EnrollmentRepository;
  private courseRepository: CourseRepository;

  constructor() {
    this.enrollmentRepository = new EnrollmentRepository();
    this.courseRepository = new CourseRepository();
  }

  async enrollInCourse(courseId: string, currentUser: AuthenticatedUser) {
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError('Course not found', 'COURSE_NOT_FOUND');
    }

    if (!course.isPublished && currentUser.role === 'STUDENT') {
      throw new ForbiddenError('Cannot enroll in an unpublished course', 'COURSE_NOT_PUBLISHED');
    }

    // Check if student is instructor of this course
    if (course.instructorId === currentUser.userId) {
      throw new ForbiddenError('Instructors cannot enroll in their own courses as students', 'SELF_ENROLLMENT_NOT_ALLOWED');
    }

    // Check duplicate enrollment
    const existing = await this.enrollmentRepository.findUnique(currentUser.userId, courseId);
    if (existing) {
      throw new ConflictError('You are already enrolled in this course', 'ALREADY_ENROLLED');
    }

    // Two clicks on Enroll both get past the check above; (studentId, courseId)
    // is unique, so the second one used to answer a generic
    // UNIQUE_CONSTRAINT_VIOLATION while the first answered ALREADY_ENROLLED.
    try {
      return await this.enrollmentRepository.create(currentUser.userId, courseId);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictError('You are already enrolled in this course', 'ALREADY_ENROLLED');
      }
      throw error;
    }
  }

  async getMyEnrollments(studentId: string) {
    return this.enrollmentRepository.findByStudentId(studentId);
  }
}
