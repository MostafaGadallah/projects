import { useState, useMemo } from 'react';
import type { Task, TaskPriority } from '@/types';

export interface TaskFilterState {
  searchQuery: string;
  selectedPriority: TaskPriority | 'all';
  selectedColumnId: string | 'all';
  selectedLabel: string | 'all';
}

export function useTaskFilters(tasks: Task[]) {
  const [filters, setFilters] = useState<TaskFilterState>({
    searchQuery: '',
    selectedPriority: 'all',
    selectedColumnId: 'all',
    selectedLabel: 'all',
  });

  const hasActiveFilters = useMemo(() => {
    return (
      filters.searchQuery.trim() !== '' ||
      filters.selectedPriority !== 'all' ||
      filters.selectedColumnId !== 'all' ||
      filters.selectedLabel !== 'all'
    );
  }, [filters]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      // Search Query filter (matches title or description)
      if (filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase();
        const matchesTitle = task.title.toLowerCase().includes(query);
        const matchesDesc = task.description?.toLowerCase().includes(query) ?? false;
        if (!matchesTitle && !matchesDesc) return false;
      }

      // Priority filter
      if (filters.selectedPriority !== 'all' && task.priority !== filters.selectedPriority) {
        return false;
      }

      // Column filter
      if (filters.selectedColumnId !== 'all' && task.columnId !== filters.selectedColumnId) {
        return false;
      }

      // Label filter
      if (filters.selectedLabel !== 'all' && !task.labelIds.includes(filters.selectedLabel)) {
        return false;
      }

      return true;
    });
  }, [tasks, filters]);

  const setSearchQuery = (searchQuery: string) =>
    setFilters((prev) => ({ ...prev, searchQuery }));

  const setSelectedPriority = (selectedPriority: TaskPriority | 'all') =>
    setFilters((prev) => ({ ...prev, selectedPriority }));

  const setSelectedColumnId = (selectedColumnId: string | 'all') =>
    setFilters((prev) => ({ ...prev, selectedColumnId }));

  const setSelectedLabel = (selectedLabel: string | 'all') =>
    setFilters((prev) => ({ ...prev, selectedLabel }));

  const clearFilters = () =>
    setFilters({
      searchQuery: '',
      selectedPriority: 'all',
      selectedColumnId: 'all',
      selectedLabel: 'all',
    });

  return {
    filters,
    filteredTasks,
    hasActiveFilters,
    setSearchQuery,
    setSelectedPriority,
    setSelectedColumnId,
    setSelectedLabel,
    clearFilters,
  };
}
