import React from 'react';
import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus } from 'lucide-react';
import type { Column as ColumnType, Task } from '@/types';
import { ColumnHeader } from './ColumnHeader';
import { TaskCard } from './TaskCard';
import { Button } from '@/components/ui/Button';

export interface ColumnProps {
  column: ColumnType;
  tasks: Task[];
  onAddTask: (columnId: string) => void;
  onEditColumn: (column: ColumnType) => void;
  onDeleteColumn: (columnId: string) => void;
  onTaskClick: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
}

export const Column: React.FC<ColumnProps> = ({
  column,
  tasks,
  onAddTask,
  onEditColumn,
  onDeleteColumn,
  onTaskClick,
  onDeleteTask,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: column.id,
    data: {
      type: 'Column',
      column,
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const taskIds = tasks.map((t) => t.id);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="w-[85vw] sm:w-80 shrink-0 flex flex-col max-h-full rounded-2xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 shadow-xs overflow-hidden"
    >
      <ColumnHeader
        column={column}
        tasksCount={tasks.length}
        onAddTask={onAddTask}
        onEditColumn={onEditColumn}
        onDeleteColumn={onDeleteColumn}
        dragHandleProps={{ ...attributes, ...listeners }}
      />

      {/* Task List Drop Zone */}
      <div className="flex-1 p-2.5 overflow-y-auto space-y-2.5 min-h-[150px] scrollbar-thin">
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onTaskClick={onTaskClick}
              onDeleteTask={onDeleteTask}
            />
          ))}
        </SortableContext>

        {tasks.length === 0 && (
          <div className="h-28 flex flex-col items-center justify-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-4 text-center">
            <p className="text-xs font-medium text-slate-400 mb-2">No tasks in this stage</p>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => onAddTask(column.id)}
              className="text-xs h-7"
            >
              Add Task
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
