import { Request, Response } from 'express';
import { AssignmentService } from '../services/assignment.service';
import { sendSuccess } from '../utils/response';
import { catchAsync } from '../utils/catchAsync';

const assignmentService = new AssignmentService();

export const getAssignmentsForCourse = catchAsync(async (req: Request, res: Response) => {
  const assignments = await assignmentService.getAssignmentsForCourse(req.params.courseId as string, req.user!);
  return sendSuccess(res, assignments, 'Assignments retrieved successfully', 200);
});

export const createAssignment = catchAsync(async (req: Request, res: Response) => {
  const assignment = await assignmentService.createAssignment(
    req.params.courseId as string,
    req.body,
    req.user!
  );
  return sendSuccess(res, assignment, 'Assignment created successfully', 201);
});

export const updateAssignment = catchAsync(async (req: Request, res: Response) => {
  const assignment = await assignmentService.updateAssignment(req.params.id as string, req.body, req.user!);
  return sendSuccess(res, assignment, 'Assignment updated successfully', 200);
});

export const deleteAssignment = catchAsync(async (req: Request, res: Response) => {
  await assignmentService.deleteAssignment(req.params.id as string, req.user!);
  return sendSuccess(res, null, 'Assignment deleted successfully', 200);
});

export const submitAssignment = catchAsync(async (req: Request, res: Response) => {
  const submission = await assignmentService.submitAssignment(req.params.id as string, req.body, req.user!);
  return sendSuccess(res, submission, 'Assignment submitted successfully', 201);
});

export const getMySubmission = catchAsync(async (req: Request, res: Response) => {
  const submission = await assignmentService.getMySubmission(req.params.id as string, req.user!);
  return sendSuccess(res, submission, 'Submission retrieved successfully', 200);
});

export const gradeSubmission = catchAsync(async (req: Request, res: Response) => {
  const submission = await assignmentService.gradeSubmission(
    req.params.submissionId as string,
    req.body,
    req.user!
  );
  return sendSuccess(res, submission, 'Submission graded successfully', 200);
});
