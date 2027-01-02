import { z } from "zod";
import { optionalDate, requiredDate } from "./dates";

// Interview Validators
export const interviewTypeEnum = z.enum(["PHONE", "VIDEO", "ONSITE", "TECHNICAL", "HR", "OTHER"]);
export const interviewStatusEnum = z.enum(["SCHEDULED", "COMPLETED", "CANCELLED", "RESCHEDULED"]);

// The fields an interview has, with no defaults in them. A partial update is
// built from this and not from the create schema: `.partial()` kept the create
// defaults, so moving an interview's location put it back to SCHEDULED and its
// type back to VIDEO.
const interviewFields = z.object({
  type: interviewTypeEnum,
  scheduledAt: requiredDate("Scheduled date/time"),
  duration: z.number().int().positive(),
  location: z.string(),
  meetingUrl: z.string().url("Invalid URL format").or(z.literal("")),
  notesText: z.string(),
  status: interviewStatusEnum,
});

export const createInterviewSchema = interviewFields.extend({
  applicationId: z.string().min(1, "Application ID is required"),
  type: interviewTypeEnum.optional().default("VIDEO"),
  duration: z.number().int().positive().optional(),
  location: z.string().optional(),
  meetingUrl: z.string().url("Invalid URL format").optional().or(z.literal("")),
  notesText: z.string().optional(),
  status: interviewStatusEnum.optional().default("SCHEDULED"),
});

export const updateInterviewSchema = interviewFields.partial().strict();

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

// Same rule as the interview: renaming a finished task used to reopen it as
// PENDING at MEDIUM priority, because the update schema carried the create
// defaults for the fields the request never mentioned.
const taskFields = z.object({
  applicationId: z.string(),
  title: z.string().min(1, "Task title is required"),
  description: z.string(),
  dueDate: optionalDate("dueDate"),
  priority: taskPriorityEnum,
  status: taskStatusEnum,
});

export const createTaskSchema = taskFields.extend({
  applicationId: z.string().optional(),
  description: z.string().optional(),
  priority: taskPriorityEnum.optional().default("MEDIUM"),
  status: taskStatusEnum.optional().default("PENDING"),
});

export const updateTaskSchema = taskFields.partial().strict();

// Reminder Validators
export const reminderStatusEnum = z.enum(["PENDING", "DISMISSED", "COMPLETED"]);

// A dismissed reminder stayed dismissed only until its title was edited: the
// update schema defaulted status back to PENDING.
const reminderFields = z.object({
  applicationId: z.string(),
  title: z.string().min(1, "Reminder title is required"),
  remindAt: requiredDate("Reminder date/time"),
  status: reminderStatusEnum,
});

export const createReminderSchema = reminderFields.extend({
  applicationId: z.string().optional(),
  status: reminderStatusEnum.optional().default("PENDING"),
});

export const updateReminderSchema = reminderFields.partial().strict();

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
