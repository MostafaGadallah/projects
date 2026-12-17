import { ProgressRepository } from '../repositories/progress.repository';
import { LessonRepository } from '../repositories/lesson.repository';
import { EnrollmentRepository } from '../repositories/enrollment.repository';
import { CourseRepository } from '../repositories/course.repository';
import { ForbiddenError, NotFoundError } from '../utils/appError';
import { AuthenticatedUser } from '../types';

export class ProgressService {
  private progressRepository: ProgressRepository;
  private lessonRepository: LessonRepository;
  private enrollmentRepository: EnrollmentRepository;
  private courseRepository: CourseRepository;

  constructor() {
    this.progressRepository = new ProgressRepository();
    this.lessonRepository = new LessonRepository();
    this.enrollmentRepository = new EnrollmentRepository();
    this.courseRepository = new CourseRepository();
  }

  async markLessonProgress(lessonId: string, isCompleted: boolean, currentUser: AuthenticatedUser) {
    const lesson = await this.lessonRepository.findById(lessonId);
    if (!lesson) {
      throw new NotFoundError('Lesson not found', 'LESSON_NOT_FOUND');
    }

    const courseId = lesson.courseId;

    // Check enrollment
    const enrollment = await this.enrollmentRepository.findUnique(currentUser.userId, courseId);
    if (!enrollment && currentUser.role === 'STUDENT') {
      throw new ForbiddenError('You must be enrolled in the course to track lesson progress', 'ENROLLMENT_REQUIRED');
    }

    // Upsert lesson progress
    const lessonProgress = await this.progressRepository.upsertLessonProgress(
      currentUser.userId,
      lessonId,
      isCompleted
    );

    // Recalculate Course Progress deterministically
    const totalLessons = (await this.lessonRepository.findByCourseId(courseId)).length;
    const completedCount = await this.progressRepository.countCompletedLessonsInCourse(
      currentUser.userId,
      courseId
    );

    const percentComplete = totalLessons > 0 ? parseFloat(((completedCount / totalLessons) * 100).toFixed(2)) : 100.0;
    const isCourseCompleted = totalLessons > 0 ? completedCount >= totalLessons : true;

    const courseProgress = await this.progressRepository.upsertCourseProgress(
      currentUser.userId,
      courseId,
      percentComplete,
      isCourseCompleted
    );

    return {
      lessonProgress,
      courseProgress,
    };
  }

  async getCourseProgress(courseId: string, currentUser: AuthenticatedUser) {
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError('Course not found', 'COURSE_NOT_FOUND');
    }

    // Reading a course's progress means being part of it: a student who never
    // enrolled was answered with the course's lesson count and structure.
    if (currentUser.role === 'STUDENT') {
      const enrollment = await this.enrollmentRepository.findUnique(currentUser.userId, courseId);
      if (!enrollment) {
        throw new ForbiddenError(
          'You must be enrolled in the course to see its progress',
          'ENROLLMENT_REQUIRED'
        );
      }
    }

    const completedLessonIds = await this.progressRepository.getCompletedLessonIdsForStudent(
      currentUser.userId,
      courseId
    );
    const progress = await this.progressRepository.findCourseProgress(currentUser.userId, courseId);

    const totalLessons = course.lessons.length;
    const percentComplete = progress ? progress.percentComplete : 0.0;

    return {
      courseId,
      totalLessons,
      completedLessonsCount: completedLessonIds.length,
      percentComplete,
      isCompleted: progress ? progress.isCompleted : false,
      completedLessonIds,
    };
  }
}
