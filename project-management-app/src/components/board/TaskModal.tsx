import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { taskSchema, type TaskFormData } from '@/lib/schemas';
import type { Task, Column } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitTask: (data: TaskFormData) => Promise<void>;
  columns: Column[];
  initialData?: Task | null;
  defaultColumnId?: string;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  onClose,
  onSubmitTask,
  columns,
  initialData,
  defaultColumnId,
}) => {
  const isEditing = !!initialData;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormData>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: '',
      description: '',
      columnId: defaultColumnId || columns[0]?.id || '',
      priority: 'medium',
      dueDate: '',
      labels: '',
    },
  });

  useEffect(() => {
    if (initialData) {
      reset({
        title: initialData.title,
        description: initialData.description || '',
        columnId: initialData.columnId,
        priority: initialData.priority,
        dueDate: initialData.dueDate ? initialData.dueDate.split('T')[0] : '',
        labels: initialData.labelIds ? initialData.labelIds.join(', ') : '',
      });
    } else {
      reset({
        title: '',
        description: '',
        columnId: defaultColumnId || columns[0]?.id || '',
        priority: 'medium',
        dueDate: '',
        labels: '',
      });
    }
  }, [initialData, defaultColumnId, columns, reset, isOpen]);

  const handleFormSubmit = async (data: TaskFormData) => {
    await onSubmitTask(data);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Task' : 'Create New Task'}
      description={
        isEditing
          ? 'Update task details, stage column, priority, or due date.'
          : 'Add a new task card to your project Kanban board.'
      }
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4" noValidate>
        <Input
          label="Task Title"
          placeholder="e.g. Implement OAuth2 refresh token auto-rotation"
          error={errors.title?.message}
          {...register('title')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="task-column"
              className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300"
            >
              Stage Column
            </label>
            <select
              id="task-column"
              className="w-full h-10 px-3 py-2 text-sm rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              {...register('columnId')}
            >
              {columns.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.title}
                </option>
              ))}
            </select>
            {errors.columnId && (
              <p className="text-xs text-red-600 font-medium">{errors.columnId.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="task-priority"
              className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300"
            >
              Priority
            </label>
            <select
              id="task-priority"
              className="w-full h-10 px-3 py-2 text-sm rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              {...register('priority')}
            >
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Due Date"
            type="date"
            error={errors.dueDate?.message}
            {...register('dueDate')}
          />

          <Input
            label="Labels / Tags"
            placeholder="e.g. API, Security, Frontend"
            helperText="Separate multiple tags with commas"
            error={errors.labels?.message}
            {...register('labels')}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="task-description"
            className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300"
          >
            Description (Optional)
          </label>
          <textarea
            id="task-description"
            rows={3}
            placeholder="Provide context, acceptance criteria, or implementation details..."
            className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            {...register('description')}
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" isLoading={isSubmitting}>
            {isEditing ? 'Save Changes' : 'Create Task'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
