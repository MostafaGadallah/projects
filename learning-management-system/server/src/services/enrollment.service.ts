import { EnrollmentRepository } from '../repositories/enrollment.repository';
import { CourseRepository } from '../repositories/course.repository';
import { ConflictError, ForbiddenError, NotFoundError } from '../utils/appError';
import { AuthenticatedUser } from '../types';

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

    return this.enrollmentRepository.create(currentUser.userId, courseId);
  }

  async getMyEnrollments(studentId: string) {
    return this.enrollmentRepository.findByStudentId(studentId);
  }
}
