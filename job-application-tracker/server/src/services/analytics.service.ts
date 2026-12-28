import { prisma } from "../config/prisma";
import { ApplicationStatus, InterviewStatus, ReminderStatus, TaskStatus } from "@prisma/client";

// Stages that count as a reply from the employer: everything past APPLIED,
// up to and including an offer.
const RESPONDED_STAGES: ApplicationStatus[] = [
  ApplicationStatus.SCREENING,
  ApplicationStatus.INTERVIEW,
  ApplicationStatus.TECHNICAL,
  ApplicationStatus.OFFER,
];

// A rejected or withdrawn application is no longer being worked.
const CLOSED_STAGES: ApplicationStatus[] = [ApplicationStatus.REJECTED, ApplicationStatus.WITHDRAWN];

const OPEN_TASK_STATES = [TaskStatus.PENDING, TaskStatus.IN_PROGRESS];

function percent(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.round((part / whole) * 100);
}

export interface AnalyticsSummary {
  totals: {
    applications: number;
    companies: number;
    activeApplications: number;
  };
  byStatus: Record<ApplicationStatus, number>;
  rates: {
    responseRate: number;
    offerRate: number;
  };
  workload: {
    upcomingInterviews: number;
    openTasks: number;
    overdueTasks: number;
    pendingReminders: number;
  };
}

/**
 * Everything the analytics dashboard shows, aggregated in the database for one
 * user. The client never downloads the applications to count them.
 */
export async function getAnalyticsSummary(userId: string): Promise<AnalyticsSummary> {
  const now = new Date();
  // A task due today is not late yet. `dueDate` holds a calendar day, so
  // comparing it with the current instant marked everything due today as
  // overdue from midnight onwards.
  const startOfToday = new Date(now);
  startOfToday.setUTCHours(0, 0, 0, 0);

  const [statusGroups, companies, upcomingInterviews, openTasks, overdueTasks, pendingReminders] =
    await Promise.all([
      prisma.jobApplication.groupBy({
        by: ["status"],
        where: { userId },
        _count: { _all: true },
      }),
      prisma.company.count({ where: { userId } }),
      prisma.interview.count({
        where: {
          status: InterviewStatus.SCHEDULED,
          scheduledAt: { gte: now },
          application: { userId },
        },
      }),
      prisma.task.count({ where: { userId, status: { in: OPEN_TASK_STATES } } }),
      prisma.task.count({
        where: { userId, status: { in: OPEN_TASK_STATES }, dueDate: { lt: startOfToday } },
      }),
      prisma.reminder.count({ where: { userId, status: ReminderStatus.PENDING } }),
    ]);

  const byStatus = Object.values(ApplicationStatus).reduce(
    (counts, status) => {
      counts[status] = 0;
      return counts;
    },
    {} as Record<ApplicationStatus, number>
  );

  for (const group of statusGroups) {
    byStatus[group.status] = group._count._all;
  }

  const applications = Object.values(byStatus).reduce((sum, count) => sum + count, 0);
  const responded = RESPONDED_STAGES.reduce((sum, status) => sum + byStatus[status], 0);
  const closed = CLOSED_STAGES.reduce((sum, status) => sum + byStatus[status], 0);

  return {
    totals: {
      applications,
      companies,
      activeApplications: applications - closed,
    },
    byStatus,
    rates: {
      responseRate: percent(responded, applications),
      offerRate: percent(byStatus[ApplicationStatus.OFFER], applications),
    },
    workload: {
      upcomingInterviews,
      openTasks,
      overdueTasks,
      pendingReminders,
    },
  };
}
