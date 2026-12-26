import type { Task, TaskPriority } from '@/types';

export interface TaskFilterState {
  searchQuery: string;
  selectedPriority: TaskPriority | 'all';
  selectedColumnId: string | 'all';
  selectedLabel: string | 'all';
}

export const EMPTY_TASK_FILTERS: TaskFilterState = {
  searchQuery: '',
  selectedPriority: 'all',
  selectedColumnId: 'all',
  selectedLabel: 'all',
};

/**
 * The board's filter rules, kept out of the hook so they can be tested without
 * a renderer. Every filter is independent: a task stays only if it passes all
 * of the ones that are set.
 */
export function filterTasks(tasks: Task[], filters: TaskFilterState): Task[] {
  const query = filters.searchQuery.trim().toLowerCase();

  return tasks.filter((task) => {
    if (query) {
      const matchesTitle = task.title.toLowerCase().includes(query);
      const matchesDescription = task.description?.toLowerCase().includes(query) ?? false;
      if (!matchesTitle && !matchesDescription) return false;
    }

    if (filters.selectedPriority !== 'all' && task.priority !== filters.selectedPriority) {
      return false;
    }

    if (filters.selectedColumnId !== 'all' && task.columnId !== filters.selectedColumnId) {
      return false;
    }

    if (filters.selectedLabel !== 'all' && !task.labelIds.includes(filters.selectedLabel)) {
      return false;
    }

    return true;
  });
}

export function hasActiveFilters(filters: TaskFilterState): boolean {
  return (
    filters.searchQuery.trim() !== '' ||
    filters.selectedPriority !== 'all' ||
    filters.selectedColumnId !== 'all' ||
    filters.selectedLabel !== 'all'
  );
}
