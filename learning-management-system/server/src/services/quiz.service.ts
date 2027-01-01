import { QuizRepository } from '../repositories/quiz.repository';
import { CourseRepository } from '../repositories/course.repository';
import { EnrollmentRepository } from '../repositories/enrollment.repository';
import {
  CreateQuizInput,
  UpdateQuizInput,
  CreateQuestionInput,
  SubmitQuizAttemptInput,
} from '../validators/quiz.validator';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../utils/appError';
import { prisma } from '../config/prisma';
import { AuthenticatedUser } from '../types';

export class QuizService {
  private quizRepository: QuizRepository;
  private courseRepository: CourseRepository;
  private enrollmentRepository: EnrollmentRepository;

  constructor() {
    this.quizRepository = new QuizRepository();
    this.courseRepository = new CourseRepository();
    this.enrollmentRepository = new EnrollmentRepository();
  }

  async getQuizzesForCourse(courseId: string, currentUser: AuthenticatedUser) {
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError('Course not found', 'COURSE_NOT_FOUND');
    }

    if (currentUser.role === 'STUDENT') {
      const isEnrolled = await this.enrollmentRepository.findUnique(currentUser.userId, courseId);
      if (!isEnrolled) {
        throw new ForbiddenError('You must be enrolled to view course quizzes', 'ENROLLMENT_REQUIRED');
      }
    } else if (currentUser.role === 'INSTRUCTOR' && course.instructorId !== currentUser.userId) {
      throw new ForbiddenError('You can only view quizzes in your own courses', 'INSUFFICIENT_PERMISSIONS');
    }

    return this.quizRepository.findByCourseId(courseId);
  }

  async getQuizDetails(quizId: string, currentUser: AuthenticatedUser) {
    const quiz = await this.quizRepository.findById(quizId);
    if (!quiz) {
      throw new NotFoundError('Quiz not found', 'QUIZ_NOT_FOUND');
    }

    if (currentUser.role === 'STUDENT') {
      const isEnrolled = await this.enrollmentRepository.findUnique(currentUser.userId, quiz.courseId);
      if (!isEnrolled) {
        throw new ForbiddenError('You must be enrolled in the course to take this quiz', 'ENROLLMENT_REQUIRED');
      }

      // Safe representation for students: strip correctAnswer field from questions
      return {
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        passingScore: quiz.passingScore,
        courseId: quiz.courseId,
        lessonId: quiz.lessonId,
        questions: quiz.questions.map((q) => ({
          id: q.id,
          questionText: q.questionText,
          options: q.options,
          points: q.points,
        })),
      };
    }

    // Instructors/Admins get full view with answer key
    return quiz;
  }

  /**
   * A quiz hangs off a lesson of its own course. Nothing checked that, so a
   * quiz could be pinned to another instructor's lesson, and an id that does
   * not exist reached the foreign key and came back as a 500.
   */
  private async assertLessonBelongsToCourse(lessonId: string | undefined, courseId: string): Promise<void> {
    if (lessonId === undefined) {
      return;
    }

    const lesson = await prisma.lesson.findUnique({ where: { id: lessonId }, select: { courseId: true } });
    if (!lesson || lesson.courseId !== courseId) {
      throw new ValidationError(
        'lessonId must name a lesson of the course the quiz belongs to',
        undefined,
        'LESSON_NOT_IN_COURSE'
      );
    }
  }

  async createQuiz(courseId: string, input: CreateQuizInput, currentUser: AuthenticatedUser) {
    const course = await this.courseRepository.findById(courseId);
    if (!course) {
      throw new NotFoundError('Course not found', 'COURSE_NOT_FOUND');
    }

    if (currentUser.role === 'INSTRUCTOR' && course.instructorId !== currentUser.userId) {
      throw new ForbiddenError('You can only create quizzes in your own courses', 'OWNERSHIP_REQUIRED');
    }

    await this.assertLessonBelongsToCourse(input.lessonId, courseId);

    return this.quizRepository.createQuiz({
      ...input,
      courseId,
    });
  }

  async updateQuiz(quizId: string, input: UpdateQuizInput, currentUser: AuthenticatedUser) {
    const quiz = await this.quizRepository.findById(quizId);
    if (!quiz) {
      throw new NotFoundError('Quiz not found', 'QUIZ_NOT_FOUND');
    }

    if (currentUser.role === 'INSTRUCTOR' && quiz.course.instructorId !== currentUser.userId) {
      throw new ForbiddenError('You can only update quizzes in your own courses', 'OWNERSHIP_REQUIRED');
    }

    await this.assertLessonBelongsToCourse(input.lessonId, quiz.courseId);

    return this.quizRepository.updateQuiz(quizId, input);
  }

  async deleteQuiz(quizId: string, currentUser: AuthenticatedUser) {
    const quiz = await this.quizRepository.findById(quizId);
    if (!quiz) {
      throw new NotFoundError('Quiz not found', 'QUIZ_NOT_FOUND');
    }

    if (currentUser.role === 'INSTRUCTOR' && quiz.course.instructorId !== currentUser.userId) {
      throw new ForbiddenError('You can only delete quizzes in your own courses', 'OWNERSHIP_REQUIRED');
    }

    // Attempts cascade with the quiz: deleting it would take the students'
    // scores with it, with nothing on the way to say so.
    const attempts = await prisma.quizAttempt.count({ where: { quizId } });
    if (attempts > 0) {
      throw new ConflictError(
        `This quiz has ${attempts} submitted attempt(s); their scores would be deleted with it`,
        'QUIZ_HAS_ATTEMPTS'
      );
    }

    return this.quizRepository.deleteQuiz(quizId);
  }

  async addQuestion(quizId: string, input: CreateQuestionInput, currentUser: AuthenticatedUser) {
    const quiz = await this.quizRepository.findById(quizId);
    if (!quiz) {
      throw new NotFoundError('Quiz not found', 'QUIZ_NOT_FOUND');
    }

    if (currentUser.role === 'INSTRUCTOR' && quiz.course.instructorId !== currentUser.userId) {
      throw new ForbiddenError('You can only add questions to quizzes in your own courses', 'OWNERSHIP_REQUIRED');
    }

    return this.quizRepository.addQuestion(quizId, input);
  }

  async submitQuizAttempt(quizId: string, input: SubmitQuizAttemptInput, currentUser: AuthenticatedUser) {
    const quiz = await this.quizRepository.findById(quizId);
    if (!quiz) {
      throw new NotFoundError('Quiz not found', 'QUIZ_NOT_FOUND');
    }

    const isEnrolled = await this.enrollmentRepository.findUnique(currentUser.userId, quiz.courseId);
    if (!isEnrolled) {
      throw new ForbiddenError('You must be enrolled in the course to submit quiz attempts', 'ENROLLMENT_REQUIRED');
    }

    let achievedScore = 0;
    let totalMaxScore = 0;

    // Evaluate answers server-side safely
    for (const question of quiz.questions) {
      totalMaxScore += question.points;
      const studentAnswer = input.answers[question.id];
      if (studentAnswer && studentAnswer.trim() === question.correctAnswer.trim()) {
        achievedScore += question.points;
      }
    }

    const percentage = totalMaxScore > 0 ? parseFloat(((achievedScore / totalMaxScore) * 100).toFixed(2)) : 0.0;
    const isPassed = percentage >= quiz.passingScore;

    const attempt = await this.quizRepository.createAttempt({
      quizId,
      studentId: currentUser.userId,
      score: achievedScore,
      maxScore: totalMaxScore,
      percentage,
      isPassed,
      submittedAnswers: input.answers,
    });

    return {
      attemptId: attempt.id,
      quizId: attempt.quizId,
      score: attempt.score,
      maxScore: attempt.maxScore,
      percentage: attempt.percentage,
      passingScore: quiz.passingScore,
      isPassed: attempt.isPassed,
      submittedAt: attempt.submittedAt,
    };
  }

  async getMyAttempts(quizId: string, currentUser: AuthenticatedUser) {
    return this.quizRepository.findStudentAttempts(quizId, currentUser.userId);
  }
}
