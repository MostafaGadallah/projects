import React from 'react';
import { Plus, Layers, KanbanSquare } from 'lucide-react';
import type { Project, Column, TaskPriority } from '@/types';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { TaskFilterBar } from './TaskFilterBar';
import type { TaskFilterState } from '@/hooks/useTaskFilters';

export interface BoardHeaderProps {
  project: Project;
  columns: Column[];
  availableLabels: string[];
  filters: TaskFilterState;
  hasActiveFilters: boolean;
  onSearchChange: (query: string) => void;
  onPriorityChange: (p: TaskPriority | 'all') => void;
  onColumnChange: (colId: string | 'all') => void;
  onLabelChange: (label: string | 'all') => void;
  onClearFilters: () => void;
  onAddColumn: () => void;
  onAddTask: () => void;
  columnsCount: number;
  tasksCount: number;
}

export const BoardHeader: React.FC<BoardHeaderProps> = ({
  project,
  columns,
  availableLabels,
  filters,
  hasActiveFilters,
  onSearchChange,
  onPriorityChange,
  onColumnChange,
  onLabelChange,
  onClearFilters,
  onAddColumn,
  onAddTask,
  columnsCount,
  tasksCount,
}) => {
  return (
    <div className="w-full flex flex-col gap-4 pb-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
      {/* Top Title & Actions Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-mono font-bold text-sm shadow-xs shrink-0">
            {project.key}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 sm:text-2xl tracking-tight">
                {project.name}
              </h1>
              <Badge variant="primary" size="sm">
                {project.category}
              </Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-2xl line-clamp-1">
              {project.description || 'Interactive project Kanban board'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={onAddColumn}
          >
            Add Column
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={onAddTask}
          >
            New Task
          </Button>
        </div>
      </div>

      {/* Filter Bar & Counters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <TaskFilterBar
          filters={filters}
          columns={columns}
          availableLabels={availableLabels}
          hasActiveFilters={hasActiveFilters}
          onSearchChange={onSearchChange}
          onPriorityChange={onPriorityChange}
          onColumnChange={onColumnChange}
          onLabelChange={onLabelChange}
          onClearFilters={onClearFilters}
        />

        <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 shrink-0">
          <span className="flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            <strong>{columnsCount}</strong> Columns
          </span>
          <span className="flex items-center gap-1">
            <KanbanSquare className="w-3.5 h-3.5 text-slate-400" />
            <strong>{tasksCount}</strong> Tasks
          </span>
        </div>
      </div>
    </div>
  );
};
