import { prisma } from '../config/prisma';
import { Quiz, Question, QuizAttempt } from '@prisma/client';

export class QuizRepository {
  async findById(id: string) {
    return prisma.quiz.findUnique({
      where: { id },
      include: {
        course: { select: { id: true, instructorId: true, isPublished: true } },
        questions: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });
  }

  async findByCourseId(courseId: string) {
    return prisma.quiz.findMany({
      where: { courseId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { questions: true, attempts: true } },
      },
    });
  }

  async createQuiz(data: {
    title: string;
    description?: string;
    passingScore?: number;
    courseId: string;
    lessonId?: string;
    questions?: Array<{
      questionText: string;
      options: string[];
      correctAnswer: string;
      points?: number;
    }>;
  }) {
    const { questions, ...quizData } = data;
    return prisma.quiz.create({
      data: {
        ...quizData,
        questions: questions
          ? {
              create: questions.map((q) => ({
                questionText: q.questionText,
                options: q.options,
                correctAnswer: q.correctAnswer,
                points: q.points ?? 10,
              })),
            }
          : undefined,
      },
      include: {
        questions: true,
      },
    });
  }

  async updateQuiz(
    id: string,
    data: Partial<{ title: string; description: string; passingScore: number; lessonId: string }>
  ): Promise<Quiz> {
    return prisma.quiz.update({
      where: { id },
      data,
    });
  }

  async deleteQuiz(id: string): Promise<Quiz> {
    return prisma.quiz.delete({
      where: { id },
    });
  }

  async addQuestion(quizId: string, data: { questionText: string; options: string[]; correctAnswer: string; points?: number }): Promise<Question> {
    return prisma.question.create({
      data: {
        quizId,
        questionText: data.questionText,
        options: data.options,
        correctAnswer: data.correctAnswer,
        points: data.points ?? 10,
      },
    });
  }

  async deleteQuestion(questionId: string): Promise<Question> {
    return prisma.question.delete({
      where: { id: questionId },
    });
  }

  async createAttempt(data: {
    quizId: string;
    studentId: string;
    score: number;
    maxScore: number;
    percentage: number;
    isPassed: boolean;
    submittedAnswers: Record<string, string>;
  }): Promise<QuizAttempt> {
    return prisma.quizAttempt.create({
      data: {
        quizId: data.quizId,
        studentId: data.studentId,
        score: data.score,
        maxScore: data.maxScore,
        percentage: data.percentage,
        isPassed: data.isPassed,
        submittedAnswers: data.submittedAnswers,
      },
    });
  }

  async findStudentAttempts(quizId: string, studentId: string): Promise<QuizAttempt[]> {
    return prisma.quizAttempt.findMany({
      where: { quizId, studentId },
      orderBy: { submittedAt: 'desc' },
    });
  }
}
