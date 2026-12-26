import { z } from "zod";
import { ActivityAction, InterviewStatus, ReminderStatus, TaskPriority, TaskStatus } from "@prisma/client";
import { applicationStatusEnum } from "./application.validator";

/**
 * The list endpoints took their query string as free text: an unknown status
 * filter dropped the filter and answered every row, and an unknown sort field
 * silently sorted by something else. Each list now declares the values it
 * understands and an unknown one is a 400.
 */
function listQuerySchema(extra: z.ZodRawShape) {
  return z
    .object({
      page: z.coerce.number().int().min(1).optional(),
      limit: z.coerce.number().int().min(1).max(100).optional(),
      search: z.string().optional(),
      sortOrder: z.enum(["asc", "desc"]).optional(),
      ...extra,
    })
    .strict();
}

const id = z.string().min(1);

export const applicationListQuerySchema = listQuerySchema({
  status: applicationStatusEnum.optional(),
  companyId: id.optional(),
  sortBy: z.enum(["createdAt", "updatedAt", "appliedAt", "positionTitle", "status"]).optional(),
});

export const companyListQuerySchema = listQuerySchema({
  sortBy: z.enum(["name", "createdAt", "updatedAt"]).optional(),
});

export const contactListQuerySchema = listQuerySchema({
  companyId: id.optional(),
  applicationId: id.optional(),
  sortBy: z.enum(["name", "createdAt"]).optional(),
});

export const interviewListQuerySchema = listQuerySchema({
  applicationId: id.optional(),
  status: z.nativeEnum(InterviewStatus).optional(),
  sortBy: z.enum(["scheduledAt", "createdAt"]).optional(),
});

export const noteListQuerySchema = listQuerySchema({
  applicationId: id.optional(),
  companyId: id.optional(),
  interviewId: id.optional(),
  sortBy: z.enum(["createdAt"]).optional(),
});

export const taskListQuerySchema = listQuerySchema({
  applicationId: id.optional(),
  status: z.nativeEnum(TaskStatus).optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  sortBy: z.enum(["dueDate", "createdAt", "priority", "status"]).optional(),
});

export const reminderListQuerySchema = listQuerySchema({
  applicationId: id.optional(),
  status: z.nativeEnum(ReminderStatus).optional(),
  sortBy: z.enum(["remindAt", "createdAt"]).optional(),
});

export const activityListQuerySchema = listQuerySchema({
  applicationId: id.optional(),
  action: z.nativeEnum(ActivityAction).optional(),
  sortBy: z.enum(["createdAt"]).optional(),
});
