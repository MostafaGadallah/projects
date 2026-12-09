import { prisma } from '../config/prisma';
import { Submission } from '@prisma/client';
import { SubmissionStatus } from '../domain/enums';

export class SubmissionRepository {
  async findUnique(assignmentId: string, studentId: string): Promise<Submission | null> {
    return prisma.submission.findUnique({
      where: {
        assignmentId_studentId: { assignmentId, studentId },
      },
    });
  }

  async findById(id: string) {
    return prisma.submission.findUnique({
      where: { id },
      include: {
        assignment: { include: { course: { select: { id: true, instructorId: true } } } },
        student: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async upsertSubmission(data: {
    assignmentId: string;
    studentId: string;
    content: string;
  }): Promise<Submission> {
    return prisma.submission.upsert({
      where: {
        assignmentId_studentId: {
          assignmentId: data.assignmentId,
          studentId: data.studentId,
        },
      },
      create: {
        assignmentId: data.assignmentId,
        studentId: data.studentId,
        content: data.content,
        status: SubmissionStatus.SUBMITTED,
      },
      update: {
        content: data.content,
        status: SubmissionStatus.SUBMITTED,
        submittedAt: new Date(),
      },
    });
  }

  async gradeSubmission(
    submissionId: string,
    score: number,
    feedback?: string
  ): Promise<Submission> {
    return prisma.submission.update({
      where: { id: submissionId },
      data: {
        score,
        feedback,
        status: SubmissionStatus.GRADED,
      },
    });
  }
}
