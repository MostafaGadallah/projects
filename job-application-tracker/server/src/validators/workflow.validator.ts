import { z } from "zod";

// A date the server can actually store. The services hand these strings to
// `new Date()`, and an unreadable one became an Invalid Date that Prisma
// answered with a 500, so the shape is checked here and answered with a 400.
const isStorableDate = (value: string): boolean => !Number.isNaN(Date.parse(value));

const requiredDate = (label: string) =>
  z
    .string()
    .min(1, `${label} is required`)
    .refine(isStorableDate, `${label} must be a real date, like 2026-03-14T09:30:00.000Z`);

const optionalDate = (label: string) =>
  z
    .string()
    .optional()
    .refine((value) => value === undefined || isStorableDate(value), `${label} must be a real date, like 2026-03-14`);

// Interview Validators
export const interviewTypeEnum = z.enum(["PHONE", "VIDEO", "ONSITE", "TECHNICAL", "HR", "OTHER"]);
export const interviewStatusEnum = z.enum(["SCHEDULED", "COMPLETED", "CANCELLED", "RESCHEDULED"]);

export const createInterviewSchema = z.object({
  applicationId: z.string().min(1, "Application ID is required"),
  type: interviewTypeEnum.optional().default("VIDEO"),
  scheduledAt: requiredDate("Scheduled date/time"),
  duration: z.number().int().positive().optional(),
  location: z.string().optional(),
  meetingUrl: z.string().url("Invalid URL format").optional().or(z.literal("")),
  notesText: z.string().optional(),
  status: interviewStatusEnum.optional().default("SCHEDULED"),
});

export const updateInterviewSchema = createInterviewSchema.partial().omit({ applicationId: true }).strict();

// Contact Validators
export const createContactSchema = z.object({
  companyId: z.string().optional(),
  applicationId: z.string().optional(),
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email format").optional().or(z.literal("")),
  phone: z.string().optional(),
  jobTitle: z.string().optional(),
  linkedinUrl: z.string().url("Invalid URL format").optional().or(z.literal("")),
  notes: z.string().optional(),
});

export const updateContactSchema = createContactSchema.partial().strict();

// Note Validators
export const createNoteSchema = z.object({
  applicationId: z.string().optional(),
  companyId: z.string().optional(),
  interviewId: z.string().optional(),
  content: z.string().min(1, "Note content cannot be empty"),
});

export const updateNoteSchema = z.object({
  content: z.string().min(1, "Note content cannot be empty"),
});

// Task Validators
export const taskPriorityEnum = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);
export const taskStatusEnum = z.enum(["PENDING", "IN_PROGRESS", "COMPLETED", "CANCELLED"]);

export const createTaskSchema = z.object({
  applicationId: z.string().optional(),
  title: z.string().min(1, "Task title is required"),
  description: z.string().optional(),
  dueDate: optionalDate("dueDate"),
  priority: taskPriorityEnum.optional().default("MEDIUM"),
  status: taskStatusEnum.optional().default("PENDING"),
});

export const updateTaskSchema = createTaskSchema.partial().strict();

// Reminder Validators
export const reminderStatusEnum = z.enum(["PENDING", "DISMISSED", "COMPLETED"]);

export const createReminderSchema = z.object({
  applicationId: z.string().optional(),
  title: z.string().min(1, "Reminder title is required"),
  remindAt: requiredDate("Reminder date/time"),
  status: reminderStatusEnum.optional().default("PENDING"),
});

export const updateReminderSchema = createReminderSchema.partial().strict();

export type CreateInterviewInput = z.infer<typeof createInterviewSchema>;
export type UpdateInterviewInput = z.infer<typeof updateInterviewSchema>;
export type CreateContactInput = z.infer<typeof createContactSchema>;
export type UpdateContactInput = z.infer<typeof updateContactSchema>;
export type CreateNoteInput = z.infer<typeof createNoteSchema>;
export type UpdateNoteInput = z.infer<typeof updateNoteSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type CreateReminderInput = z.infer<typeof createReminderSchema>;
export type UpdateReminderInput = z.infer<typeof updateReminderSchema>;
