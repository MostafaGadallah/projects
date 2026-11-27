import React, { useState } from 'react';
import { Clock, Tag, Edit2, Trash2 } from 'lucide-react';
import type { Task, Column, TaskPriority } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { TaskComments } from './TaskComments';
import { TaskActivity } from './TaskActivity';
import { formatDate, getDaysRemaining } from '@/utils/formatters';

export interface TaskDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: Task | null;
  columns: Column[];
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onCommentsCountChange?: (taskId: string, count: number) => void;
}

export const TaskDetailsModal: React.FC<TaskDetailsModalProps> = ({
  isOpen,
  onClose,
  task,
  columns,
  onEditTask,
  onDeleteTask,
  onCommentsCountChange,
}) => {
  const [activeTab, setActiveTab] = useState<'details' | 'comments' | 'activity'>('details');

  if (!task) return null;

  const currentColumn = columns.find((c) => c.id === task.columnId);
  const daysInfo = task.dueDate ? getDaysRemaining(task.dueDate) : null;

  const getPriorityBadge = (priority: TaskPriority) => {
    switch (priority) {
      case 'urgent':
        return <Badge variant="danger">Urgent</Badge>;
      case 'high':
        return <Badge variant="warning">High</Badge>;
      case 'medium':
        return <Badge variant="primary">Medium</Badge>;
      case 'low':
        return <Badge variant="default">Low</Badge>;
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={task.title} maxWidth="lg">
      <div className="flex flex-col gap-5">
        {/* Header Badges & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            {getPriorityBadge(task.priority)}
            {currentColumn && (
              <span className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                {currentColumn.title}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Edit2 className="w-3.5 h-3.5" />}
              onClick={() => {
                onClose();
                onEditTask(task);
              }}
            >
              Edit
            </Button>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Trash2 className="w-3.5 h-3.5" />}
              onClick={() => {
                onClose();
                onDeleteTask(task.id);
              }}
              className="text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
            >
              Delete
            </Button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 text-xs font-medium">
          <button
            onClick={() => setActiveTab('details')}
            className={`pb-2 px-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'details'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            Details
          </button>
          <button
            onClick={() => setActiveTab('comments')}
            className={`pb-2 px-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'comments'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            Comments ({task.commentsCount})
          </button>
          <button
            onClick={() => setActiveTab('activity')}
            className={`pb-2 px-1 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'activity'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            Activity Log
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'details' && (
          <div className="space-y-4 text-xs text-slate-700 dark:text-slate-300">
            <div>
              <h5 className="font-semibold text-slate-900 dark:text-slate-100 mb-1 uppercase text-[10px] tracking-wider text-slate-400">
                Description
              </h5>
              <p className="whitespace-pre-wrap leading-relaxed bg-slate-50 dark:bg-slate-900 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800">
                {task.description || 'No description provided.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <h5 className="font-semibold text-slate-900 dark:text-slate-100 mb-1 uppercase text-[10px] tracking-wider text-slate-400">
                  Due Date
                </h5>
                {daysInfo ? (
                  <div className="flex items-center gap-1.5 font-medium">
                    <Clock className="w-4 h-4 text-slate-400" />
                    <span>{formatDate(task.dueDate || '')}</span>
                    <span
                      className={`text-[11px] ${
                        daysInfo.isOverdue ? 'text-red-600 font-semibold' : 'text-slate-500'
                      }`}
                    >
                      ({daysInfo.text})
                    </span>
                  </div>
                ) : (
                  <span className="text-slate-400">No due date set</span>
                )}
              </div>

              <div>
                <h5 className="font-semibold text-slate-900 dark:text-slate-100 mb-1 uppercase text-[10px] tracking-wider text-slate-400">
                  Labels
                </h5>
                <div className="flex flex-wrap gap-1.5">
                  {task.labelIds.length > 0 ? (
                    task.labelIds.map((label) => (
                      <span
                        key={label}
                        className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-medium"
                      >
                        <Tag className="w-3 h-3 text-slate-400" />
                        {label}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-400">No labels attached</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'comments' && (
          <TaskComments
            taskId={task.id}
            onCommentsCountChange={(count) => onCommentsCountChange?.(task.id, count)}
          />
        )}

        {activeTab === 'activity' && <TaskActivity taskId={task.id} />}
      </div>
    </Modal>
  );
};
