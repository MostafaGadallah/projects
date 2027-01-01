import { AssignmentRepository } from '../repositories/assignment.repository';
import { SubmissionRepository } from '../repositories/submission.repository';
import { CourseRepository } from '../repositories/course.repository';
import { EnrollmentRepository } from '../repositories/enrollment.repository';
import {
  CreateAssignmentInput,
  UpdateAssignmentInput,
  SubmitAssignmentInput,
  GradeSubmissionInput,
} from '../validators/assignment.validator';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../utils/appError';
import { prisma } from '../config/prisma';
import { AuthenticatedUser } from '../types';

export class AssignmentService {
  private assignmentRepository: AssignmentRepository;
  private submissionRepository: SubmissionRepository;
  private courseRepository: CourseRepository;
  private enrollmentRepository: EnrollmentRepository;

  constructor() {
    this.assignmentRepository = new AssignmentRepository();
    this.submissionRepository = new SubmissionRepository();
    this.courseRepository = new CourseRepository();
    this.enrollmentRepository = new EnrollmentRepository();
  }

  async getAssignmentsForCourse(courseId: string, currentUser: AuthenticatedUser) {
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError('Course not found', 'COURSE_NOT_FOUND');
    }

    if (currentUser.role === 'STUDENT') {
      const isEnrolled = await this.enrollmentRepository.findUnique(currentUser.userId, courseId);
      if (!isEnrolled) {
        throw new ForbiddenError('You must be enrolled to view course assignments', 'ENROLLMENT_REQUIRED');
      }
    } else if (currentUser.role === 'INSTRUCTOR' && course.instructorId !== currentUser.userId) {
      throw new ForbiddenError('You can only view assignments in your own courses', 'INSUFFICIENT_PERMISSIONS');
    }

    return this.assignmentRepository.findByCourseId(courseId);
  }

  async createAssignment(courseId: string, input: CreateAssignmentInput, currentUser: AuthenticatedUser) {
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError('Course not found', 'COURSE_NOT_FOUND');
    }

    if (currentUser.role === 'INSTRUCTOR' && course.instructorId !== currentUser.userId) {
      throw new ForbiddenError('You can only create assignments in your own courses', 'OWNERSHIP_REQUIRED');
    }

    return this.assignmentRepository.create({
      ...input,
      courseId,
    });
  }

  async updateAssignment(assignmentId: string, input: UpdateAssignmentInput, currentUser: AuthenticatedUser) {
    const assignment = await this.assignmentRepository.findById(assignmentId);
    if (!assignment) {
      throw new NotFoundError('Assignment not found', 'ASSIGNMENT_NOT_FOUND');
    }

    if (currentUser.role === 'INSTRUCTOR' && assignment.course.instructorId !== currentUser.userId) {
      throw new ForbiddenError('You can only update assignments in your own courses', 'OWNERSHIP_REQUIRED');
    }

    return this.assignmentRepository.update(assignmentId, input);
  }

  async deleteAssignment(assignmentId: string, currentUser: AuthenticatedUser) {
    const assignment = await this.assignmentRepository.findById(assignmentId);
    if (!assignment) {
      throw new NotFoundError('Assignment not found', 'ASSIGNMENT_NOT_FOUND');
    }

    if (currentUser.role === 'INSTRUCTOR' && assignment.course.instructorId !== currentUser.userId) {
      throw new ForbiddenError('You can only delete assignments in your own courses', 'OWNERSHIP_REQUIRED');
    }

    // Submissions cascade with the assignment, grades included. Refuse while
    // anyone has handed work in.
    const submissions = await prisma.submission.count({ where: { assignmentId } });
    if (submissions > 0) {
      throw new ConflictError(
        `This assignment has ${submissions} submission(s); their grades would be deleted with it`,
        'ASSIGNMENT_HAS_SUBMISSIONS'
      );
    }

    return this.assignmentRepository.delete(assignmentId);
  }

  async submitAssignment(assignmentId: string, input: SubmitAssignmentInput, currentUser: AuthenticatedUser) {
    const assignment = await this.assignmentRepository.findById(assignmentId);
    if (!assignment) {
      throw new NotFoundError('Assignment not found', 'ASSIGNMENT_NOT_FOUND');
    }

    const isEnrolled = await this.enrollmentRepository.findUnique(currentUser.userId, assignment.courseId);
    if (!isEnrolled) {
      throw new ForbiddenError('You must be enrolled in the course to submit this assignment', 'ENROLLMENT_REQUIRED');
    }

    // Handing work in again after it was graded left the old score and feedback
    // on a submission that said it was waiting to be marked, so the student read
    // a grade for work the instructor had never seen.
    const existing = await this.submissionRepository.findUnique(assignmentId, currentUser.userId);
    if (existing && existing.status === 'GRADED') {
      throw new ConflictError(
        'This submission has already been graded; ask the instructor to reopen it before handing it in again',
        'SUBMISSION_ALREADY_GRADED'
      );
    }

    return this.submissionRepository.upsertSubmission({
      assignmentId,
      studentId: currentUser.userId,
      content: input.content,
    });
  }

  async getMySubmission(assignmentId: string, currentUser: AuthenticatedUser) {
    const submission = await this.submissionRepository.findUnique(assignmentId, currentUser.userId);
    if (!submission) {
      throw new NotFoundError('Submission not found', 'SUBMISSION_NOT_FOUND');
    }
    return submission;
  }

  async gradeSubmission(submissionId: string, input: GradeSubmissionInput, currentUser: AuthenticatedUser) {
    const submission = await this.submissionRepository.findById(submissionId);
    if (!submission) {
      throw new NotFoundError('Submission not found', 'SUBMISSION_NOT_FOUND');
    }

    if (currentUser.role === 'INSTRUCTOR' && submission.assignment.course.instructorId !== currentUser.userId) {
      throw new ForbiddenError('You can only grade submissions for your own courses', 'OWNERSHIP_REQUIRED');
    }

    // An out-of-range score is a bad value, not a missing permission: 422 like
    // a negative score, not the 403 the caller used to get.
    if (input.score > submission.assignment.maxPoints) {
      throw new ValidationError(
        `Score cannot exceed maximum assignment points of ${submission.assignment.maxPoints}`,
        undefined,
        'INVALID_SCORE'
      );
    }

    return this.submissionRepository.gradeSubmission(submissionId, input.score, input.feedback);
  }
}
