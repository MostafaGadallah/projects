import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Clock, MessageSquare, GripVertical, Trash2 } from 'lucide-react';
import type { Task, TaskPriority } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { formatDate, getDaysRemaining } from '@/utils/formatters';

export interface TaskCardProps {
  task: Task;
  onTaskClick: (task: Task) => void;
  onDeleteTask?: (taskId: string) => void;
  isOverlay?: boolean;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onTaskClick,
  onDeleteTask,
  isOverlay = false,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: {
      type: 'Task',
      task,
    },
    disabled: isOverlay,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const getPriorityBadge = (priority: TaskPriority) => {
    switch (priority) {
      case 'urgent':
        return <Badge variant="danger" size="sm">Urgent</Badge>;
      case 'high':
        return <Badge variant="warning" size="sm">High</Badge>;
      case 'medium':
        return <Badge variant="primary" size="sm">Medium</Badge>;
      case 'low':
        return <Badge variant="default" size="sm">Low</Badge>;
    }
  };

  const daysInfo = task.dueDate ? getDaysRemaining(task.dueDate) : null;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative bg-white dark:bg-slate-900 border rounded-xl p-3.5 shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer ${
        isOverlay
          ? 'border-blue-500 shadow-xl ring-2 ring-blue-500/20 rotate-2'
          : 'border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
      }`}
      onClick={() => onTaskClick(task)}
    >
      {/* Top Card Meta Bar */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          {getPriorityBadge(task.priority)}
          {task.labelIds.map((label) => (
            <span
              key={label}
              className="px-1.5 py-0.5 text-xs font-medium rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
            >
              {label}
            </span>
          ))}
        </div>

        {/* Drag Handle & Delete Action */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {onDeleteTask && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteTask(task.id);
              }}
              aria-label="Delete task"
              className="w-11 h-11 -m-3 flex items-center justify-center text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-md transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            {...attributes}
            {...listeners}
            onClick={(e) => e.stopPropagation()}
            className="w-11 h-11 -m-3 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-grab active:cursor-grabbing rounded-md"
            aria-label="Drag task"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Task Title */}
      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug mb-1">
        {task.title}
      </h4>

      {/* Description Preview */}
      {task.description && (
        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-3">
          {task.description}
        </p>
      )}

      {/* Bottom Footer Details */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
        {daysInfo ? (
          <span
            className={`flex items-center gap-1 font-medium ${
              daysInfo.isOverdue ? 'text-red-600 dark:text-red-400 font-semibold' : ''
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            {formatDate(task.dueDate || '')}
          </span>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-3">
          {task.commentsCount > 0 && (
            <span className="flex items-center gap-1">
              <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
              {task.commentsCount}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
