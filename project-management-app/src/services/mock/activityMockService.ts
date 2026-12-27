import type { TaskActivity } from '@/types';
import { createId } from '@/lib/ids';

const STORAGE_KEY = 'planpulse_activities_mock';

function getStoredActivities(): TaskActivity[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? (JSON.parse(data) as TaskActivity[]) : [];
  } catch {
    return [];
  }
}

function setStoredActivities(activities: TaskActivity[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(activities));
  } catch (error) {
    console.error('Failed to save activities:', error);
  }
}

export const activityMockService = {
  async getActivitiesByTaskId(taskId: string): Promise<TaskActivity[]> {
    await new Promise((resolve) => setTimeout(resolve, 150));
    const activities = getStoredActivities();
    return activities.filter((a) => a.taskId === taskId);
  },

  async logActivity(taskId: string, action: string, details?: string, userName = 'Demo User'): Promise<TaskActivity> {
    const activities = getStoredActivities();
    const newActivity: TaskActivity = {
      id: createId('act'),
      taskId,
      userId: 'usr-demo-1',
      userName,
      action,
      details,
      createdAt: new Date().toISOString(),
    };
    activities.unshift(newActivity);
    setStoredActivities(activities);
    return newActivity;
  },
};
