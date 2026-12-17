import React from 'react';
import { Plus, Edit2, Trash2, GripVertical } from 'lucide-react';
import type { Column } from '@/types';
import { Button } from '@/components/ui/Button';

export interface ColumnHeaderProps {
  column: Column;
  tasksCount: number;
  onAddTask: (columnId: string) => void;
  onEditColumn: (column: Column) => void;
  onDeleteColumn: (columnId: string) => void;
  dragHandleProps?: Record<string, unknown>;
}

export const ColumnHeader: React.FC<ColumnHeaderProps> = ({
  column,
  tasksCount,
  onAddTask,
  onEditColumn,
  onDeleteColumn,
  dragHandleProps,
}) => {
  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-t-xl bg-slate-100/80 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-700/80">
      <div className="flex items-center gap-2 min-w-0">
        <button
          {...dragHandleProps}
          className="w-11 h-11 -m-3 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-grab active:cursor-grabbing rounded-md shrink-0"
          aria-label="Drag column"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 truncate">
          {column.title}
        </h3>
        <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 shrink-0">
          {tasksCount}
        </span>
      </div>

      <div className="flex items-center gap-0.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onAddTask(column.id)}
          aria-label="Add task to column"
          className="w-11 h-11 p-0 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-md"
        >
          <Plus className="w-3.5 h-3.5" />
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => onEditColumn(column)}
          aria-label="Edit column"
          className="w-11 h-11 p-0 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-md"
        >
          <Edit2 className="w-3.5 h-3.5" />
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => onDeleteColumn(column.id)}
          aria-label="Delete column"
          className="w-11 h-11 p-0 text-slate-500 hover:text-red-600 dark:hover:text-red-400 rounded-md"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
};
