import React, { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCorners,
  type DragStartEvent,
  type DragOverEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  horizontalListSortingStrategy,
  arrayMove,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import type { Column as ColumnType, Task } from '@/types';
import { Column } from './Column';
import { TaskCard } from './TaskCard';
import { Button } from '@/components/ui/Button';

export interface BoardViewProps {
  columns: ColumnType[];
  tasks: Task[];
  onAddTask: (columnId?: string) => void;
  onEditColumn: (column: ColumnType) => void;
  onDeleteColumn: (columnId: string) => void;
  onTaskClick: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onReorderColumns: (columns: ColumnType[]) => void;
  onReorderTasks: (tasks: Task[]) => void;
  onAddColumn: () => void;
}

export const BoardView: React.FC<BoardViewProps> = ({
  columns,
  tasks,
  onAddTask,
  onEditColumn,
  onDeleteColumn,
  onTaskClick,
  onDeleteTask,
  onReorderColumns,
  onReorderTasks,
  onAddColumn,
}) => {
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [activeColumn, setActiveColumn] = useState<ColumnType | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const columnIds = columns.map((col) => col.id);

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const activeData = active.data.current;

    if (activeData?.type === 'Task') {
      setActiveTask(activeData.task as Task);
    } else if (activeData?.type === 'Column') {
      setActiveColumn(activeData.column as ColumnType);
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const activeData = active.data.current;
    const overData = over.data.current;

    const isActiveTask = activeData?.type === 'Task';
    const isOverTask = overData?.type === 'Task';
    const isOverColumn = overData?.type === 'Column';

    if (!isActiveTask) return;

    // Dropping a Task over another Task
    if (isOverTask) {
      const activeIndex = tasks.findIndex((t) => t.id === activeId);
      const overIndex = tasks.findIndex((t) => t.id === overId);

      if (tasks[activeIndex].columnId !== tasks[overIndex].columnId) {
        const updatedTasks = [...tasks];
        updatedTasks[activeIndex] = {
          ...updatedTasks[activeIndex],
          columnId: tasks[overIndex].columnId,
        };
        onReorderTasks(arrayMove(updatedTasks, activeIndex, overIndex));
      }
    }

    // Dropping a Task over an empty Column
    if (isOverColumn) {
      const activeIndex = tasks.findIndex((t) => t.id === activeId);
      if (tasks[activeIndex].columnId !== overId) {
        const updatedTasks = [...tasks];
        updatedTasks[activeIndex] = {
          ...updatedTasks[activeIndex],
          columnId: overId as string,
        };
        onReorderTasks(updatedTasks);
      }
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
    setActiveColumn(null);

    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const activeData = active.data.current;
    if (activeData?.type === 'Column') {
      const activeIndex = columns.findIndex((c) => c.id === activeId);
      const overIndex = columns.findIndex((c) => c.id === overId);
      onReorderColumns(arrayMove(columns, activeIndex, overIndex));
    } else if (activeData?.type === 'Task') {
      const activeIndex = tasks.findIndex((t) => t.id === activeId);
      const overIndex = tasks.findIndex((t) => t.id === overId);
      if (activeIndex !== -1 && overIndex !== -1) {
        onReorderTasks(arrayMove(tasks, activeIndex, overIndex));
      }
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex-1 flex gap-4 overflow-x-auto pb-6 pt-2 scrollbar-thin">
        <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
          {columns.map((column) => {
            const columnTasks = tasks.filter((t) => t.columnId === column.id);
            return (
              <Column
                key={column.id}
                column={column}
                tasks={columnTasks}
                onAddTask={(colId) => onAddTask(colId)}
                onEditColumn={onEditColumn}
                onDeleteColumn={onDeleteColumn}
                onTaskClick={onTaskClick}
                onDeleteTask={onDeleteTask}
              />
            );
          })}
        </SortableContext>

        {/* Add Column Placeholder Card */}
        <div className="w-[85vw] sm:w-80 shrink-0 h-40 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center justify-center p-4 bg-slate-50/40 dark:bg-slate-900/30">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={onAddColumn}
          >
            Add New Column
          </Button>
        </div>
      </div>

      <DragOverlay>
        {activeColumn ? (
          <Column
            column={activeColumn}
            tasks={tasks.filter((t) => t.columnId === activeColumn.id)}
            onAddTask={() => {}}
            onEditColumn={() => {}}
            onDeleteColumn={() => {}}
            onTaskClick={() => {}}
            onDeleteTask={() => {}}
          />
        ) : activeTask ? (
          <TaskCard task={activeTask} onTaskClick={() => {}} isOverlay />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};
