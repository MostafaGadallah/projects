import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Project, Column, Task } from '@/types';
import { projectMockService } from '@/services/mock/projectMockService';
import { boardMockService } from '@/services/mock/boardMockService';
import { taskMockService } from '@/services/mock/taskMockService';
import { useTaskFilters } from '@/hooks/useTaskFilters';
import { BoardHeader } from '@/components/board/BoardHeader';
import { BoardView } from '@/components/board/BoardView';
import { TaskModal } from '@/components/board/TaskModal';
import { ColumnModal } from '@/components/board/ColumnModal';
import { TaskDetailsModal } from '@/components/board/TaskDetailsModal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { LoadingState } from '@/components/common/LoadingState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageContainer } from '@/components/ui/PageContainer';
import type { TaskFormData, ColumnFormData } from '@/lib/schemas';
import { ROUTES } from '@/constants';

export const ProjectDetailPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [columns, setColumns] = useState<Column[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Modals state
  const [isTaskModalOpen, setIsTaskModalOpen] = useState<boolean>(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [targetColumnId, setTargetColumnId] = useState<string | undefined>();

  const [isColumnModalOpen, setIsColumnModalOpen] = useState<boolean>(false);
  const [editingColumn, setEditingColumn] = useState<Column | null>(null);

  const [selectedTaskDetails, setSelectedTaskDetails] = useState<Task | null>(null);

  // Deletion confirm states
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
  const [deletingColumnId, setDeletingColumnId] = useState<string | null>(null);

  const {
    filters,
    filteredTasks,
    hasActiveFilters,
    setSearchQuery,
    setSelectedPriority,
    setSelectedColumnId,
    setSelectedLabel,
    clearFilters,
  } = useTaskFilters(tasks);

  const loadData = useCallback(async () => {
    if (!projectId) return;
    setIsLoading(true);
    setError(null);
    try {
      const proj = await projectMockService.getProjectById(projectId);
      if (!proj) {
        setError('Project not found');
        return;
      }
      setProject(proj);

      const board = await boardMockService.getBoardByProjectId(projectId);
      setColumns(board.columns || []);

      const tList = await taskMockService.getTasksByProjectId(projectId);
      setTasks(tList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load project details');
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateOrUpdateTask = async (formData: TaskFormData) => {
    if (!projectId) return;
    try {
      if (editingTask) {
        const updated = await taskMockService.updateTask(editingTask.id, formData);
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      } else {
        const defaultColId = targetColumnId || columns[0]?.id || `col-${projectId}-1`;
        const created = await taskMockService.createTask(projectId, {
          ...formData,
          columnId: formData.columnId || defaultColId,
        });
        setTasks((prev) => [...prev, created]);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Task save failed');
    }
  };

  const handleDeleteTask = async () => {
    if (!deletingTaskId) return;
    try {
      await taskMockService.deleteTask(deletingTaskId);
      setTasks((prev) => prev.filter((t) => t.id !== deletingTaskId));
      if (selectedTaskDetails?.id === deletingTaskId) {
        setSelectedTaskDetails(null);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete task');
    } finally {
      setDeletingTaskId(null);
    }
  };

  const handleCreateOrUpdateColumn = async (formData: ColumnFormData) => {
    if (!projectId) return;
    try {
      if (editingColumn) {
        const updated = await boardMockService.updateColumn(projectId, editingColumn.id, formData.title);
        setColumns((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      } else {
        const created = await boardMockService.createColumn(projectId, formData.title);
        setColumns((prev) => [...prev, created]);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Column save failed');
    }
  };

  const handleDeleteColumn = async () => {
    if (!projectId || !deletingColumnId) return;
    try {
      // The dialog says the tasks inside go with the column, so they do.
      await taskMockService.deleteTasksByColumn(projectId, deletingColumnId);
      await boardMockService.deleteColumn(projectId, deletingColumnId);
      setTasks((prev) => prev.filter((t) => t.columnId !== deletingColumnId));
      setColumns((prev) => prev.filter((c) => c.id !== deletingColumnId));
      if (selectedTaskDetails?.columnId === deletingColumnId) {
        setSelectedTaskDetails(null);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete column');
    } finally {
      setDeletingColumnId(null);
    }
  };

  const handleReorderColumns = async (reorderedColumns: Column[]) => {
    if (!projectId) return;
    setColumns(reorderedColumns);
    await boardMockService.reorderColumns(projectId, reorderedColumns);
  };

  const handleReorderTasks = async (reorderedTasks: Task[]) => {
    if (!projectId) return;
    setTasks(reorderedTasks);
    await taskMockService.reorderTasks(projectId, reorderedTasks);
  };

  if (isLoading) {
    return (
      <PageContainer title="Loading Board...">
        <LoadingState message="Fetching Kanban board & workload..." />
      </PageContainer>
    );
  }

  if (error || !project) {
    return (
      <PageContainer title="Error">
        <ErrorState
          message={error || 'Project not found'}
          onRetry={() => navigate(ROUTES.PROJECTS)}
        />
      </PageContainer>
    );
  }

  const availableLabels = Array.from(new Set(tasks.flatMap((t) => t.labelIds)));

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col p-4 sm:p-6 max-w-[1600px] mx-auto w-full">
      <BoardHeader
        project={project}
        columns={columns}
        availableLabels={availableLabels}
        filters={filters}
        hasActiveFilters={hasActiveFilters}
        onSearchChange={setSearchQuery}
        onPriorityChange={setSelectedPriority}
        onColumnChange={setSelectedColumnId}
        onLabelChange={setSelectedLabel}
        onClearFilters={clearFilters}
        onAddColumn={() => {
          setEditingColumn(null);
          setIsColumnModalOpen(true);
        }}
        onAddTask={() => {
          setEditingTask(null);
          setTargetColumnId(columns[0]?.id);
          setIsTaskModalOpen(true);
        }}
        columnsCount={columns.length}
        tasksCount={tasks.length}
      />

      <BoardView
        columns={columns}
        tasks={filteredTasks}
        onAddTask={(colId) => {
          setEditingTask(null);
          setTargetColumnId(colId);
          setIsTaskModalOpen(true);
        }}
        onEditColumn={(col) => {
          setEditingColumn(col);
          setIsColumnModalOpen(true);
        }}
        onDeleteColumn={(colId) => setDeletingColumnId(colId)}
        onTaskClick={(task) => setSelectedTaskDetails(task)}
        onDeleteTask={(taskId) => setDeletingTaskId(taskId)}
        onReorderColumns={handleReorderColumns}
        onReorderTasks={handleReorderTasks}
        onAddColumn={() => {
          setEditingColumn(null);
          setIsColumnModalOpen(true);
        }}
      />

      {/* Task Modal */}
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => {
          setIsTaskModalOpen(false);
          setEditingTask(null);
          setTargetColumnId(undefined);
        }}
        columns={columns}
        onSubmitTask={handleCreateOrUpdateTask}
        initialData={editingTask}
        defaultColumnId={targetColumnId}
      />

      {/* Column Modal */}
      <ColumnModal
        isOpen={isColumnModalOpen}
        onClose={() => {
          setIsColumnModalOpen(false);
          setEditingColumn(null);
        }}
        onSubmitColumn={handleCreateOrUpdateColumn}
        initialData={editingColumn}
      />

      {/* Task Details Modal */}
      <TaskDetailsModal
        isOpen={!!selectedTaskDetails}
        onClose={() => setSelectedTaskDetails(null)}
        task={selectedTaskDetails}
        columns={columns}
        onEditTask={(task) => {
          setEditingTask(task);
          setIsTaskModalOpen(true);
        }}
        onDeleteTask={(taskId) => setDeletingTaskId(taskId)}
        onCommentsCountChange={(taskId, count) => {
          setTasks((prev) =>
            prev.map((t) => (t.id === taskId ? { ...t, commentsCount: count } : t))
          );
        }}
      />

      {/* Confirm Task Delete */}
      <ConfirmDialog
        isOpen={!!deletingTaskId}
        onClose={() => setDeletingTaskId(null)}
        onConfirm={handleDeleteTask}
        title="Delete Task?"
        message="Are you sure you want to delete this task? This action cannot be undone."
        confirmText="Delete Task"
        isDanger
      />

      {/* Confirm Column Delete */}
      <ConfirmDialog
        isOpen={!!deletingColumnId}
        onClose={() => setDeletingColumnId(null)}
        onConfirm={handleDeleteColumn}
        title="Delete Column?"
        message="Are you sure you want to delete this column? All tasks inside it will also be removed."
        confirmText="Delete Column"
        isDanger
      />
    </div>
  );
};
