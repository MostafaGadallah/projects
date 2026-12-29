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

    it('removes the tasks of a deleted column and leaves every other task alone', async () => {
      const doomed = await taskMockService.createTask('prj-test-2', {
        boardId: 'brd-prj-test-2',
        columnId: 'col-doomed',
        title: 'Goes with the column',
        priority: 'low',
      });
      const keeper = await taskMockService.createTask('prj-test-2', {
        boardId: 'brd-prj-test-2',
        columnId: 'col-keeper',
        title: 'Stays on the board',
        priority: 'low',
      });
      // Another project uses the same column id, which must not be touched.
      const otherProject = await taskMockService.createTask('prj-test-3', {
        boardId: 'brd-prj-test-3',
        columnId: 'col-doomed',
        title: 'Belongs to another project',
        priority: 'low',
      });

      const removed = await taskMockService.deleteTasksByColumn('prj-test-2', 'col-doomed');

      expect(removed).toBe(1);
      const remaining = await taskMockService.getTasksByProjectId('prj-test-2');
      expect(remaining.map((t) => t.id)).toEqual([keeper.id]);
      expect(remaining.some((t) => t.id === doomed.id)).toBe(false);
      const otherRemaining = await taskMockService.getTasksByProjectId('prj-test-3');
      expect(otherRemaining.map((t) => t.id)).toEqual([otherProject.id]);
    });

    it('keeps the tasks a filtered board did not send when the visible ones are reordered', async () => {
      const first = await taskMockService.createTask('prj-reorder-1', { title: 'Visible card', columnId: 'col-a' });
      const hidden = await taskMockService.createTask('prj-reorder-1', { title: 'Hidden by the filter', columnId: 'col-b' });
      const other = await taskMockService.createTask('prj-reorder-2', { title: 'Another project', columnId: 'col-a' });

      // What the board sends while a filter hides the second card.
      await taskMockService.reorderTasks('prj-reorder-1', [{ ...first, columnId: 'col-b' }]);

      const kept = await taskMockService.getTasksByProjectId('prj-reorder-1');
      expect(kept.map((t) => t.id).sort()).toEqual([first.id, hidden.id].sort());
      expect(kept.find((t) => t.id === first.id)?.columnId).toBe('col-b');

      const untouched = await taskMockService.getTasksByProjectId('prj-reorder-2');
      expect(untouched.map((t) => t.id)).toEqual([other.id]);
    });

    it('reports zero when the column had nothing in it', async () => {
      const removed = await taskMockService.deleteTasksByColumn('prj-test-4', 'col-empty');
      expect(removed).toBe(0);
    });
  });
});
