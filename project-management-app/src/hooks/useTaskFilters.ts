import { useState, useMemo } from 'react';
import type { Task, TaskPriority } from '@/types';
import {
  EMPTY_TASK_FILTERS,
  filterTasks,
  hasActiveFilters,
  type TaskFilterState,
} from '@/lib/taskFilters';

export type { TaskFilterState } from '@/lib/taskFilters';

export function useTaskFilters(tasks: Task[]) {
  const [filters, setFilters] = useState<TaskFilterState>(EMPTY_TASK_FILTERS);

  const filtersActive = useMemo(() => hasActiveFilters(filters), [filters]);
  const filteredTasks = useMemo(() => filterTasks(tasks, filters), [tasks, filters]);

  const setSearchQuery = (searchQuery: string) =>
    setFilters((prev) => ({ ...prev, searchQuery }));

  const setSelectedPriority = (selectedPriority: TaskPriority | 'all') =>
    setFilters((prev) => ({ ...prev, selectedPriority }));

  const setSelectedColumnId = (selectedColumnId: string | 'all') =>
    setFilters((prev) => ({ ...prev, selectedColumnId }));

  const setSelectedLabel = (selectedLabel: string | 'all') =>
    setFilters((prev) => ({ ...prev, selectedLabel }));

  const clearFilters = () => setFilters(EMPTY_TASK_FILTERS);

  return {
    filters,
    filteredTasks,
    hasActiveFilters: filtersActive,
    setSearchQuery,
    setSelectedPriority,
    setSelectedColumnId,
    setSelectedLabel,
    clearFilters,
  };
}
