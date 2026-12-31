import { LessonRepository } from '../repositories/lesson.repository';
import { CourseRepository } from '../repositories/course.repository';
import { EnrollmentRepository } from '../repositories/enrollment.repository';
import { ProgressRepository } from '../repositories/progress.repository';
import { CreateLessonInput, UpdateLessonInput } from '../validators/lesson.validator';
import { ForbiddenError, NotFoundError } from '../utils/appError';
import { AuthenticatedUser } from '../types';

export class LessonService {
  private lessonRepository: LessonRepository;
  private courseRepository: CourseRepository;
  private enrollmentRepository: EnrollmentRepository;
  private progressRepository: ProgressRepository;

  constructor() {
    this.lessonRepository = new LessonRepository();
    this.courseRepository = new CourseRepository();
    this.enrollmentRepository = new EnrollmentRepository();
    this.progressRepository = new ProgressRepository();
  }

  async getLessonsForCourse(courseId: string, currentUser?: AuthenticatedUser) {
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError('Course not found', 'COURSE_NOT_FOUND');
    }

    // Access control:
    // Instructors owning the course or Admins can access
    // Students can access if enrolled and course is published
    if (!currentUser) {
      throw new ForbiddenError('Authentication required to view course lessons', 'UNAUTHENTICATED');
    }

    if (currentUser.role === 'STUDENT') {
      if (!course.isPublished) {
        throw new NotFoundError('Course not found', 'COURSE_NOT_FOUND');
      }
      const isEnrolled = await this.enrollmentRepository.findUnique(currentUser.userId, courseId);
      if (!isEnrolled) {
        throw new ForbiddenError('You must be enrolled in this course to access lessons', 'ENROLLMENT_REQUIRED');
      }
    } else if (currentUser.role === 'INSTRUCTOR' && course.instructorId !== currentUser.userId) {
      throw new ForbiddenError('You do not have access to this course\'s lessons', 'INSUFFICIENT_PERMISSIONS');
    }

    return this.lessonRepository.findByCourseId(courseId);
  }

  async getLessonById(lessonId: string, currentUser?: AuthenticatedUser) {
    const lesson = await this.lessonRepository.findById(lessonId);
    if (!lesson) {
      throw new NotFoundError('Lesson not found', 'LESSON_NOT_FOUND');
    }

    const course = lesson.course;
    if (!currentUser) {
      throw new ForbiddenError('Authentication required to view lesson', 'UNAUTHENTICATED');
    }

    if (currentUser.role === 'STUDENT') {
      if (!course.isPublished) {
        throw new NotFoundError('Lesson not found', 'LESSON_NOT_FOUND');
      }
      const isEnrolled = await this.enrollmentRepository.findUnique(currentUser.userId, course.id);
      if (!isEnrolled) {
        throw new ForbiddenError('You must be enrolled in this course to view this lesson', 'ENROLLMENT_REQUIRED');
      }
    } else if (currentUser.role === 'INSTRUCTOR' && course.instructorId !== currentUser.userId) {
      throw new ForbiddenError('You do not have access to this lesson', 'INSUFFICIENT_PERMISSIONS');
    }

    return lesson;
  }

  async createLesson(courseId: string, input: CreateLessonInput, currentUser: AuthenticatedUser) {
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError('Course not found', 'COURSE_NOT_FOUND');
    }

    if (currentUser.role === 'INSTRUCTOR' && course.instructorId !== currentUser.userId) {
      throw new ForbiddenError('You can only add lessons to your own courses', 'OWNERSHIP_REQUIRED');
    }

    let order = input.order;
    if (order === undefined) {
      const maxOrder = await this.lessonRepository.getMaxOrder(courseId);
      order = maxOrder + 1;
    }

    const lesson = await this.lessonRepository.create({
      title: input.title,
      content: input.content,
      order,
      courseId,
    });

    await this.progressRepository.recalculateCourseProgress(courseId);
    return lesson;
  }

  async updateLesson(lessonId: string, input: UpdateLessonInput, currentUser: AuthenticatedUser) {
    const lesson = await this.lessonRepository.findById(lessonId);
    if (!lesson) {
      throw new NotFoundError('Lesson not found', 'LESSON_NOT_FOUND');
    }

    if (currentUser.role === 'INSTRUCTOR' && lesson.course.instructorId !== currentUser.userId) {
      throw new ForbiddenError('You can only modify lessons in your own courses', 'OWNERSHIP_REQUIRED');
    }

    return this.lessonRepository.update(lessonId, input);
  }

  async deleteLesson(lessonId: string, currentUser: AuthenticatedUser) {
    const lesson = await this.lessonRepository.findById(lessonId);
    if (!lesson) {
      throw new NotFoundError('Lesson not found', 'LESSON_NOT_FOUND');
    }

    if (currentUser.role === 'INSTRUCTOR' && lesson.course.instructorId !== currentUser.userId) {
      throw new ForbiddenError('You can only delete lessons in your own courses', 'OWNERSHIP_REQUIRED');
    }

    const removed = await this.lessonRepository.delete(lessonId);
    await this.progressRepository.recalculateCourseProgress(lesson.courseId);
    return removed;
  }
}
