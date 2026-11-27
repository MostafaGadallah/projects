export interface Project {
  id: string;
  key: string;
  name: string;
  description: string;
  ownerId: string;
  membersCount: number;
  tasksCount: number;
  completedTasksCount: number;
  progressPercentage: number;
  category: string;
  updatedAt: string;
  createdAt: string;
}

export interface ProjectSummary {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
}
