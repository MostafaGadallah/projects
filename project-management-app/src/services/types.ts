import type { User, Project, Board, Column, Task, TaskComment, TaskActivity } from '@/types';
import type { ProjectFormData, TaskFormData } from '@/lib/schemas';

export interface IAuthService {
  login(email: string): Promise<User>;
  getCurrentUser(): Promise<User | null>;
  logout(): Promise<void>;
}

export interface IProjectService {
  getProjects(): Promise<Project[]>;
  getProjectById(id: string): Promise<Project | undefined>;
  createProject(data: ProjectFormData): Promise<Project>;
  updateProject(id: string, data: ProjectFormData): Promise<Project>;
  deleteProject(id: string): Promise<void>;
}

export interface IBoardService {
  getBoardByProjectId(projectId: string): Promise<Board>;
  createColumn(projectId: string, title: string): Promise<Column>;
  updateColumn(projectId: string, columnId: string, title: string): Promise<Column>;
  deleteColumn(projectId: string, columnId: string): Promise<void>;
  reorderColumns(projectId: string, columns: Column[]): Promise<void>;
}

export interface ITaskService {
  getTasksByProjectId(projectId: string): Promise<Task[]>;
  createTask(projectId: string, data: TaskFormData & { columnId?: string }): Promise<Task>;
  updateTask(taskId: string, data: Partial<TaskFormData>): Promise<Task>;
  deleteTask(taskId: string): Promise<void>;
  reorderTasks(projectId: string, tasks: Task[]): Promise<void>;
}

export interface ICommentService {
  getCommentsByTaskId(taskId: string): Promise<TaskComment[]>;
  addComment(taskId: string, content: string, userName?: string): Promise<TaskComment>;
  deleteComment(commentId: string): Promise<void>;
}

export interface IActivityService {
  getActivitiesByTaskId(taskId: string): Promise<TaskActivity[]>;
  logActivity(taskId: string, action: string, details?: string, userName?: string): Promise<TaskActivity>;
}
