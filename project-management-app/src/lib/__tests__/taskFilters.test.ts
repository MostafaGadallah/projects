import { describe, it, expect } from 'vitest';
import type { Task } from '@/types';
import { EMPTY_TASK_FILTERS, filterTasks, hasActiveFilters } from '../taskFilters';

function task(overrides: Partial<Task> & { id: string }): Task {
  return {
    projectId: 'prj-1',
    boardId: 'brd-prj-1',
    columnId: 'col-1',
    title: 'Untitled',
    description: '',
    status: 'todo',
    priority: 'medium',
    assigneeId: 'usr-1',
    creatorId: 'usr-1',
    labelIds: [],
    commentsCount: 0,
    order: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  } as Task;
}

const tasks: Task[] = [
  task({ id: 't1', title: 'Fix login redirect', description: 'Session cookie drops', priority: 'urgent', columnId: 'col-1', labelIds: ['Security'] }),
  task({ id: 't2', title: 'Write release notes', description: 'Cover the API changes', priority: 'low', columnId: 'col-2', labelIds: ['Docs'] }),
  task({ id: 't3', title: 'Add dark theme', description: undefined, priority: 'medium', columnId: 'col-2', labelIds: ['UI', 'Security'] }),
];

const ids = (list: Task[]) => list.map((t) => t.id);

describe('filterTasks', () => {
  it('returns every task when nothing is set', () => {
    expect(ids(filterTasks(tasks, EMPTY_TASK_FILTERS))).toEqual(['t1', 't2', 't3']);
  });

  it('searches the title, ignoring case', () => {
    expect(ids(filterTasks(tasks, { ...EMPTY_TASK_FILTERS, searchQuery: 'LOGIN' }))).toEqual(['t1']);
  });

  it('searches the description as well as the title', () => {
    expect(ids(filterTasks(tasks, { ...EMPTY_TASK_FILTERS, searchQuery: 'cookie' }))).toEqual(['t1']);
    expect(ids(filterTasks(tasks, { ...EMPTY_TASK_FILTERS, searchQuery: 'api changes' }))).toEqual(['t2']);
  });

  it('treats a task with no description as a task that does not match one', () => {
    expect(ids(filterTasks(tasks, { ...EMPTY_TASK_FILTERS, searchQuery: 'undefined' }))).toEqual([]);
  });

  it('ignores spaces around the search term instead of matching nothing', () => {
    expect(ids(filterTasks(tasks, { ...EMPTY_TASK_FILTERS, searchQuery: '   theme   ' }))).toEqual(['t3']);
  });

  it('filters by priority', () => {
    expect(ids(filterTasks(tasks, { ...EMPTY_TASK_FILTERS, selectedPriority: 'low' }))).toEqual(['t2']);
  });

  it('filters by column', () => {
    expect(ids(filterTasks(tasks, { ...EMPTY_TASK_FILTERS, selectedColumnId: 'col-2' }))).toEqual(['t2', 't3']);
  });

  it('filters by label', () => {
    expect(ids(filterTasks(tasks, { ...EMPTY_TASK_FILTERS, selectedLabel: 'Security' }))).toEqual(['t1', 't3']);
  });

  it('requires every set filter to pass, not any of them', () => {
    const both = filterTasks(tasks, {
      ...EMPTY_TASK_FILTERS,
      selectedColumnId: 'col-2',
      selectedLabel: 'Security',
    });
    expect(ids(both)).toEqual(['t3']);

    const none = filterTasks(tasks, {
      ...EMPTY_TASK_FILTERS,
      selectedPriority: 'urgent',
      selectedColumnId: 'col-2',
    });
    expect(ids(none)).toEqual([]);
  });

  it('keeps the order the board gave it', () => {
    const filtered = filterTasks(tasks, { ...EMPTY_TASK_FILTERS, selectedColumnId: 'col-2' });
    expect(ids(filtered)).toEqual(['t2', 't3']);
  });
});

describe('hasActiveFilters', () => {
  it('is false for the empty state', () => {
    expect(hasActiveFilters(EMPTY_TASK_FILTERS)).toBe(false);
  });

  it('ignores whitespace in the search box', () => {
    expect(hasActiveFilters({ ...EMPTY_TASK_FILTERS, searchQuery: '   ' })).toBe(false);
  });

  it('is true when any single filter is set', () => {
    expect(hasActiveFilters({ ...EMPTY_TASK_FILTERS, searchQuery: 'x' })).toBe(true);
    expect(hasActiveFilters({ ...EMPTY_TASK_FILTERS, selectedPriority: 'high' })).toBe(true);
    expect(hasActiveFilters({ ...EMPTY_TASK_FILTERS, selectedColumnId: 'col-1' })).toBe(true);
    expect(hasActiveFilters({ ...EMPTY_TASK_FILTERS, selectedLabel: 'UI' })).toBe(true);
  });
});
