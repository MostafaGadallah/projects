import { CourseRepository, CourseFilterOptions } from '../repositories/course.repository';
import { CategoryRepository } from '../repositories/category.repository';
import { CreateCourseInput, UpdateCourseInput } from '../validators/course.validator';
import { ConflictError, ForbiddenError, NotFoundError } from '../utils/appError';
import { prisma } from '../config/prisma';
import { AuthenticatedUser } from '../types';

export class CourseService {
  private courseRepository: CourseRepository;
  private categoryRepository: CategoryRepository;

  constructor() {
    this.courseRepository = new CourseRepository();
    this.categoryRepository = new CategoryRepository();
  }

  async getCourses(options: CourseFilterOptions, currentUser?: AuthenticatedUser) {
    // A student - and anyone not signed in - sees the published catalogue only.
    let isPublishedFilter = options.isPublished;
    let publishedOrOwnedBy: string | undefined;

    if (!currentUser || currentUser.role === 'STUDENT') {
      isPublishedFilter = true;
    } else if (currentUser.role === 'INSTRUCTOR') {
      // An instructor sees the catalogue plus their own drafts. The listing used
      // to apply no filter at all for an instructor, so every other instructor's
      // unpublished draft appeared in it while the course itself answered 403
      // by id.
      publishedOrOwnedBy = currentUser.userId;
    }

    return this.courseRepository.findMany({
      ...options,
      isPublished: isPublishedFilter,
      publishedOrOwnedBy,
    });
  }

  async getCourseById(id: string, currentUser?: AuthenticatedUser) {
    const course = await this.courseRepository.findById(id);
    if (!course) {
      throw new NotFoundError('Course not found', 'COURSE_NOT_FOUND');
    }

    // Un-published courses can only be viewed by the owning instructor or an admin
    if (!course.isPublished) {
      if (!currentUser) {
        throw new NotFoundError('Course not found', 'COURSE_NOT_FOUND');
      }
      if (currentUser.role === 'STUDENT') {
        throw new NotFoundError('Course not found', 'COURSE_NOT_FOUND');
      }
      if (currentUser.role === 'INSTRUCTOR' && course.instructorId !== currentUser.userId) {
        throw new ForbiddenError('You are not authorized to view this unpublished course', 'INSUFFICIENT_PERMISSIONS');
      }
    }

    return course;
  }

  async createCourse(input: CreateCourseInput, currentUser: AuthenticatedUser) {
    // Verify category exists
    const category = await this.categoryRepository.findById(input.categoryId);
    if (!category) {
      throw new NotFoundError('Selected category does not exist', 'CATEGORY_NOT_FOUND');
    }

    return this.courseRepository.create({
      title: input.title,
      description: input.description,
      categoryId: input.categoryId,
      instructorId: currentUser.userId,
      isPublished: input.isPublished ?? false,
    });
  }

  async updateCourse(courseId: string, input: UpdateCourseInput, currentUser: AuthenticatedUser) {
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError('Course not found', 'COURSE_NOT_FOUND');
    }

    // Ownership check: Instructor can only edit their own course
    if (currentUser.role === 'INSTRUCTOR' && course.instructorId !== currentUser.userId) {
      throw new ForbiddenError('You do not have permission to modify another instructor\'s course', 'OWNERSHIP_REQUIRED');
    }

    if (input.categoryId) {
      const category = await this.categoryRepository.findById(input.categoryId);
      if (!category) {
        throw new NotFoundError('Selected category does not exist', 'CATEGORY_NOT_FOUND');
      }
    }

    return this.courseRepository.update(courseId, input);
  }

  async deleteCourse(courseId: string, currentUser: AuthenticatedUser) {
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError('Course not found', 'COURSE_NOT_FOUND');
    }

    if (currentUser.role === 'INSTRUCTOR' && course.instructorId !== currentUser.userId) {
      throw new ForbiddenError('You do not have permission to delete another instructor\'s course', 'OWNERSHIP_REQUIRED');
    }

    // Deleting a course cascades into its enrollments, lessons, progress,
    // assignments, quizzes and submissions: a student's whole record of the
    // course goes with it, silently. Refuse while anyone is enrolled.
    const enrolled = await prisma.enrollment.count({ where: { courseId } });
    if (enrolled > 0) {
      throw new ConflictError(
        `This course has ${enrolled} enrolled student(s); their progress and submissions would be deleted with it`,
        'COURSE_HAS_ENROLLMENTS'
      );
    }

    return this.courseRepository.delete(courseId);
  }

  async togglePublishStatus(courseId: string, isPublished: boolean, currentUser: AuthenticatedUser) {
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError('Course not found', 'COURSE_NOT_FOUND');
    }

    if (currentUser.role === 'INSTRUCTOR' && course.instructorId !== currentUser.userId) {
      throw new ForbiddenError('You do not have permission to change publication status of this course', 'OWNERSHIP_REQUIRED');
    }

    return this.courseRepository.update(courseId, { isPublished });
  }
}
