import type { Project } from '@/types';
import { RECENT_PROJECTS_MOCK } from '@/constants/mockData';
import { createId } from '@/lib/ids';

const STORAGE_KEY = 'planpulse_projects_mock';

function getStoredProjects(): Project[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(RECENT_PROJECTS_MOCK));
      return RECENT_PROJECTS_MOCK;
    }
    return JSON.parse(data) as Project[];
  } catch {
    return RECENT_PROJECTS_MOCK;
  }
}

function setStoredProjects(projects: Project[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch (error) {
    console.error('Failed to store projects in localStorage:', error);
  }
}

export const projectMockService = {
  async getProjects(): Promise<Project[]> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return getStoredProjects();
  },

  async getProjectById(id: string): Promise<Project | null> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const projects = getStoredProjects();
    return projects.find((p) => p.id === id) || null;
  },

  async createProject(data: {
    name: string;
    key: string;
    description?: string;
    category: string;
  }): Promise<Project> {
    await new Promise((resolve) => setTimeout(resolve, 400));
    const projects = getStoredProjects();

    const newProject: Project = {
      id: createId('prj'),
      key: data.key.toUpperCase(),
      name: data.name,
      description: data.description || '',
      ownerId: 'usr-1',
      membersCount: 1,
      tasksCount: 0,
      completedTasksCount: 0,
      progressPercentage: 0,
      category: data.category,
      updatedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };

    const updated = [newProject, ...projects];
    setStoredProjects(updated);
    return newProject;
  },

  async updateProject(
    id: string,
    data: Partial<Pick<Project, 'name' | 'key' | 'description' | 'category'>>
  ): Promise<Project> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const projects = getStoredProjects();
    const index = projects.findIndex((p) => p.id === id);

    if (index === -1) {
      throw new Error('Project not found');
    }

    const updatedProject: Project = {
      ...projects[index],
      ...data,
      key: data.key ? data.key.toUpperCase() : projects[index].key,
      updatedAt: new Date().toISOString(),
    };

    projects[index] = updatedProject;
    setStoredProjects(projects);
    return updatedProject;
  },

  async deleteProject(id: string): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const projects = getStoredProjects();
    const filtered = projects.filter((p) => p.id !== id);
    setStoredProjects(filtered);
  },
};
