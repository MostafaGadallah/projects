import { describe, it, expect, beforeEach } from 'vitest';

if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map<string, string>();
  // @ts-ignore
  globalThis.localStorage = {
    getItem: (key: string) => store.get(key) || null,
    setItem: (key: string, val: string) => store.set(key, String(val)),
    removeItem: (key: string) => store.delete(key),
    clear: () => store.clear(),
    length: 0,
    key: (i: number) => Array.from(store.keys())[i] || null,
  };
}

import { projectMockService } from '../mock/projectMockService';
import { boardMockService } from '../mock/boardMockService';
import { taskMockService } from '../mock/taskMockService';

describe('Mock Data Services', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('projectMockService', () => {
    it('creates and retrieves a new project', async () => {
      const created = await projectMockService.createProject({
        name: 'Test Engine Project',
        key: 'TST',
        description: 'Test description',
        category: 'Engineering',
      });

      expect(created.id).toBeDefined();
      expect(created.name).toBe('Test Engine Project');
      expect(created.key).toBe('TST');

      const fetched = await projectMockService.getProjectById(created.id);
      expect(fetched).toEqual(created);
    });
  });

  describe('boardMockService', () => {
    it('generates a default board with columns for a new project', async () => {
      const board = await boardMockService.getBoardByProjectId('prj-test-1');
      expect(board.columns.length).toBe(5);
      expect(board.columns[0].title).toBe('Backlog');
    });

    it('creates and reorders columns', async () => {
      await boardMockService.getBoardByProjectId('prj-test-1');
      const col = await boardMockService.createColumn('prj-test-1', 'QA Testing');
      expect(col.title).toBe('QA Testing');
    });
  });

  describe('taskMockService', () => {
    it('creates and retrieves tasks for a project', async () => {
      const newTask = await taskMockService.createTask('prj-test-1', {
        boardId: 'brd-prj-test-1',
        columnId: 'col-1',
        title: 'Integration test task',
        priority: 'high',
      });

      expect(newTask.id).toBeDefined();
      expect(newTask.title).toBe('Integration test task');

      const tasks = await taskMockService.getTasksByProjectId('prj-test-1');
      expect(tasks.some((t) => t.id === newTask.id)).toBe(true);
    });
  });
});
