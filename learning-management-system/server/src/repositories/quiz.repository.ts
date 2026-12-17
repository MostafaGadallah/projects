import { prisma } from '../config/prisma';
import { Quiz, Question, QuizAttempt } from '@prisma/client';
import { fromJsonColumn, toJsonColumn } from '../domain/json';

/** A question as the API uses it: options are an array, not a JSON string. */
export type QuestionView = Omit<Question, 'options'> & { options: string[] };

/** An attempt as the API uses it: answers are an object, not a JSON string. */
export type AttemptView = Omit<QuizAttempt, 'submittedAnswers'> & {
  submittedAnswers: Record<string, string>;
};

function toQuestionView(question: Question): QuestionView {
  return { ...question, options: fromJsonColumn<string[]>(question.options) ?? [] };
}

function toAttemptView(attempt: QuizAttempt): AttemptView {
  return { ...attempt, submittedAnswers: fromJsonColumn<Record<string, string>>(attempt.submittedAnswers) ?? {} };
}

export class QuizRepository {
  async findById(id: string) {
    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: {
        course: { select: { id: true, instructorId: true, isPublished: true } },
        questions: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!quiz) return null;
    return { ...quiz, questions: quiz.questions.map(toQuestionView) };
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
    const quiz = await prisma.quiz.create({
      data: {
        ...quizData,
        questions: questions
          ? {
              create: questions.map((q) => ({
                questionText: q.questionText,
                options: toJsonColumn(q.options),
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

    return { ...quiz, questions: quiz.questions.map(toQuestionView) };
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

  async addQuestion(
    quizId: string,
    data: { questionText: string; options: string[]; correctAnswer: string; points?: number }
  ): Promise<QuestionView> {
    const question = await prisma.question.create({
      data: {
        quizId,
        questionText: data.questionText,
        options: toJsonColumn(data.options),
        correctAnswer: data.correctAnswer,
        points: data.points ?? 10,
      },
    });

    return toQuestionView(question);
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
  }): Promise<AttemptView> {
    const attempt = await prisma.quizAttempt.create({
      data: {
        quizId: data.quizId,
        studentId: data.studentId,
        score: data.score,
        maxScore: data.maxScore,
        percentage: data.percentage,
        isPassed: data.isPassed,
        submittedAnswers: toJsonColumn(data.submittedAnswers),
      },
    });

    return toAttemptView(attempt);
  }

  async findStudentAttempts(quizId: string, studentId: string): Promise<AttemptView[]> {
    const attempts = await prisma.quizAttempt.findMany({
      where: { quizId, studentId },
      orderBy: { submittedAt: 'desc' },
    });

    return attempts.map(toAttemptView);
  }
}
