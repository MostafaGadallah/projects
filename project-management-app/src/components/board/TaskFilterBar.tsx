import React from 'react';
import { Search, X, Filter } from 'lucide-react';
import type { Column, TaskPriority } from '@/types';
import type { TaskFilterState } from '@/hooks/useTaskFilters';
import { Button } from '@/components/ui/Button';

export interface TaskFilterBarProps {
  filters: TaskFilterState;
  columns: Column[];
  availableLabels: string[];
  hasActiveFilters: boolean;
  onSearchChange: (query: string) => void;
  onPriorityChange: (p: TaskPriority | 'all') => void;
  onColumnChange: (colId: string | 'all') => void;
  onLabelChange: (label: string | 'all') => void;
  onClearFilters: () => void;
}

export const TaskFilterBar: React.FC<TaskFilterBarProps> = ({
  filters,
  columns,
  availableLabels,
  hasActiveFilters,
  onSearchChange,
  onPriorityChange,
  onColumnChange,
  onLabelChange,
  onClearFilters,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-2 max-w-3xl">
      {/* Search Bar */}
      <div className="relative min-w-[200px] flex-1">
        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        <input
          type="text"
          placeholder="Filter tasks by title or content..."
          value={filters.searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full h-11 sm:h-8 pl-8 pr-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {filters.searchQuery && (
          <button
            onClick={() => onSearchChange('')}
            className="absolute right-0 w-11 h-11 flex items-center justify-center top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Priority Dropdown */}
      <select
        value={filters.selectedPriority}
        onChange={(e) => onPriorityChange(e.target.value as TaskPriority | 'all')}
        className="h-11 sm:h-8 px-2.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
      >
        <option value="all">All Priorities</option>
        <option value="urgent">Urgent</option>
        <option value="high">High</option>
        <option value="medium">Medium</option>
        <option value="low">Low</option>
      </select>

      {/* Column Dropdown */}
      <select
        value={filters.selectedColumnId}
        onChange={(e) => onColumnChange(e.target.value)}
        className="h-11 sm:h-8 px-2.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
      >
        <option value="all">All Columns</option>
        {columns.map((col) => (
          <option key={col.id} value={col.id}>
            {col.title}
          </option>
        ))}
      </select>

      {/* Label Dropdown */}
      {availableLabels.length > 0 && (
        <select
          value={filters.selectedLabel}
          onChange={(e) => onLabelChange(e.target.value)}
          className="h-11 sm:h-8 px-2.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
        >
          <option value="all">All Labels</option>
          {availableLabels.map((lbl) => (
            <option key={lbl} value={lbl}>
              {lbl}
            </option>
          ))}
        </select>
      )}

      {/* Reset Button */}
      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearFilters}
          leftIcon={<Filter className="w-3.5 h-3.5" />}
          className="h-8 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
        >
          Clear
        </Button>
      )}
    </div>
  );
};
