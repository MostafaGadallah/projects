import type { Task, TaskPriority } from '@/types';
import type { TaskFormData } from '@/lib/schemas';
import { createId } from '@/lib/ids';

const STORAGE_KEY = 'planpulse_tasks_mock';

const DEFAULT_TASKS: Task[] = [
  {
    id: 'tsk-101',
    projectId: 'prj-1',
    boardId: 'brd-prj-1',
    columnId: 'col-prj-1-3', // In Progress
    title: 'Implement OAuth2 refresh token auto-rotation',
    description: 'Ensure token interceptor handles 401 response smoothly with background queue.',
    status: 'in_progress',
    priority: 'urgent',
    assigneeId: 'usr-1',
    creatorId: 'usr-1',
    dueDate: new Date(Date.now() + 86400000 * 2).toISOString(),
    labelIds: ['Security', 'API'],
    commentsCount: 4,
    order: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'tsk-102',
    projectId: 'prj-1',
    boardId: 'brd-prj-1',
    columnId: 'col-prj-1-2', // To Do
    title: 'Audit accessibility contrast for dark theme components',
    description: 'Ensure text and focus borders comply with WCAG 2.1 AA standards.',
    status: 'todo',
    priority: 'high',
    assigneeId: 'usr-1',
    creatorId: 'usr-1',
    dueDate: new Date(Date.now() + 86400000 * 4).toISOString(),
    labelIds: ['Accessibility', 'UI'],
    commentsCount: 2,
    order: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'tsk-103',
    projectId: 'prj-1',
    boardId: 'brd-prj-1',
    columnId: 'col-prj-1-4', // In Review
    title: 'Optimize list virtualization with FlashList recycling',
    description: 'Benchmark rendering performance under 1000 items workload.',
    status: 'in_review',
    priority: 'medium',
    assigneeId: 'usr-1',
    creatorId: 'usr-1',
    dueDate: new Date(Date.now() + 86400000 * 7).toISOString(),
    labelIds: ['Performance'],
    commentsCount: 7,
    order: 3,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

function getStoredTasks(): Task[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_TASKS));
      return DEFAULT_TASKS;
    }
    return JSON.parse(data) as Task[];
  } catch {
    return DEFAULT_TASKS;
  }
}

function setStoredTasks(tasks: Task[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error('Failed to save tasks to localStorage:', error);
  }
}

export const taskMockService = {
  async getTasksByProjectId(projectId: string): Promise<Task[]> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const all = getStoredTasks();
    return all.filter((t) => t.projectId === projectId);
  },

  async createTask(
    projectId: string,
    data: Partial<TaskFormData> & { title: string; columnId?: string; boardId?: string }
  ): Promise<Task> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const all = getStoredTasks();

    const boardId = data.boardId || `brd-${projectId}`;
    const columnId = data.columnId || `col-${projectId}-1`;

    const labelIds = data.labels
      ? data.labels
          .split(',')
          .map((l) => l.trim())
          .filter(Boolean)
      : [];

    const newTask: Task = {
      id: createId('tsk'),
      projectId,
      boardId,
      columnId,
      title: data.title,
      description: data.description || '',
      status: 'todo',
      priority: data.priority as TaskPriority,
      assigneeId: 'usr-1',
      creatorId: 'usr-1',
      dueDate: data.dueDate || undefined,
      labelIds,
      commentsCount: 0,
      order: all.length + 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updated = [newTask, ...all];
    setStoredTasks(updated);
    return newTask;
  },

  async updateTask(
    taskId: string,
    data: Partial<TaskFormData & { columnId?: string }>
  ): Promise<Task> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const all = getStoredTasks();
    const index = all.findIndex((t) => t.id === taskId);

    if (index === -1) {
      throw new Error('Task not found');
    }

    const current = all[index];
    const labelIds = data.labels !== undefined
      ? data.labels
          .split(',')
          .map((l) => l.trim())
          .filter(Boolean)
      : current.labelIds;

    const updatedTask: Task = {
      ...current,
      title: data.title !== undefined ? data.title : current.title,
      description: data.description !== undefined ? data.description : current.description,
      priority: data.priority !== undefined ? (data.priority as TaskPriority) : current.priority,
      columnId: data.columnId !== undefined ? data.columnId : current.columnId,
      dueDate: data.dueDate !== undefined ? data.dueDate : current.dueDate,
      labelIds,
      updatedAt: new Date().toISOString(),
    };

    all[index] = updatedTask;
    setStoredTasks(all);
    return updatedTask;
  },

  async deleteTask(taskId: string): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const all = getStoredTasks();
    const filtered = all.filter((t) => t.id !== taskId);
    setStoredTasks(filtered);
  },

  /**
   * The confirm dialog promises that deleting a column removes the tasks inside
   * it. Until this existed the column went and its tasks stayed behind with a
   * column id nothing rendered, so they were gone from the board but still
   * counted and could not be reached. Returns how many were removed.
   */
  async deleteTasksByColumn(projectId: string, columnId: string): Promise<number> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const all = getStoredTasks();
    const remaining = all.filter((t) => !(t.projectId === projectId && t.columnId === columnId));
    const removed = all.length - remaining.length;
    if (removed > 0) {
      setStoredTasks(remaining);
    }
    return removed;
  },

  // The project id stays in the signature the service interface declares; the
  // merge below works from the ids it was given, not from the project.
  async reorderTasks(_projectId: string, updatedProjectTasks: Task[]): Promise<void> {
    const all = getStoredTasks();
    // The board sends the cards it is showing, which is only the tasks that pass
    // the active filters. Writing that list back as the project's tasks deleted
    // every hidden one, so the cards that were sent keep their new order and
    // the rest of the project's tasks stay where they were.
    const sentIds = new Set(updatedProjectTasks.map((t) => t.id));
    const untouched = all.filter((t) => !sentIds.has(t.id));
    setStoredTasks([...updatedProjectTasks, ...untouched]);
  },
};
