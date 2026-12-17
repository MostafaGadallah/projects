import React, { useState } from 'react';
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  Plus,
  ArrowUpRight,
  KanbanSquare,
  Sparkles,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { PageContainer } from '@/components/ui/PageContainer';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProjectModal } from '@/components/projects/ProjectModal';
import { projectMockService } from '@/services/mock/projectMockService';
import { ROUTES } from '@/constants';
import { CURRENT_USER_MOCK, RECENT_PROJECTS_MOCK, UPCOMING_TASKS_MOCK } from '@/constants/mockData';
import { formatDate, getDaysRemaining } from '@/utils/formatters';
import type { TaskPriority } from '@/types';
import type { ProjectFormData } from '@/lib/schemas';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);

  // KPI Metrics calculated from local typed demo data
  const totalProjects = RECENT_PROJECTS_MOCK.length;
  const totalTasks = UPCOMING_TASKS_MOCK.length;
  const completedTasks = 18;
  // A task with no due date is not "due soon"; counting the empty string as a
  // date used to put every undated task in this number.
  const dueSoonTasks = UPCOMING_TASKS_MOCK.filter(
    (t) => Boolean(t.dueDate) && !getDaysRemaining(t.dueDate as string).isOverdue
  ).length;

  const handleCreateProject = async (data: ProjectFormData) => {
    const created = await projectMockService.createProject(data);
    navigate(ROUTES.PROJECT_DETAIL(created.id));
  };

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
    <PageContainer
      title={`Good morning, ${CURRENT_USER_MOCK.name.split(' ')[0]} 👋`}
      subtitle="Here is what is happening across your projects today."
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => navigate(ROUTES.PROJECTS)}
          >
            New Task
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setIsModalOpen(true)}
          >
            Create Project
          </Button>
        </div>
      }
    >
      {/* What the account is working on right now */}
      <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-blue-600/10 via-indigo-600/10 to-purple-600/10 border border-blue-200 dark:border-blue-900/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {totalProjects} projects active, {dueSoonTasks} tasks due this week
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pick up where you left off, or open the project directory to see everything.
            </p>
          </div>
        </div>
        <Link
          to={ROUTES.PROJECTS}
          className="shrink-0 inline-flex items-center gap-1.5 h-11 px-4 rounded-lg bg-blue-600 text-white text-sm font-semibold"
        >
          Open board <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Active Projects */}
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Active Projects
              </p>
              <h4 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                {totalProjects}
              </h4>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-1 inline-block">
                +2 this month
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <FolderKanban className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        {/* Total Tasks */}
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total Tasks
              </p>
              <h4 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                {totalTasks + 67}
              </h4>
              <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 inline-block">
                Across {totalProjects} projects
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <KanbanSquare className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        {/* Completed Tasks */}
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Completed Tasks
              </p>
              <h4 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                {completedTasks}
              </h4>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-1 inline-block">
                72% resolution rate
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        {/* Due Soon */}
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Due This Week
              </p>
              <h4 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                {dueSoonTasks}
              </h4>
              <span className="text-xs text-amber-600 dark:text-amber-400 font-medium mt-1 inline-block">
                Requires attention
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Projects Column */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between py-4">
              <div>
                <CardTitle>Recent Projects</CardTitle>
                <CardDescription>Overview of active project progress and workload</CardDescription>
              </div>
              <Link to={ROUTES.PROJECTS}>
                <Button variant="ghost" size="sm" rightIcon={<ArrowUpRight className="w-4 h-4" />}>
                  View All
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-slate-100 dark:divide-slate-800">
              {RECENT_PROJECTS_MOCK.map((project) => (
                <div
                  key={project.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {project.key}
                      </span>
                      <Link
                        to={ROUTES.PROJECT_DETAIL(project.id)}
                        className="text-base font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 truncate"
                      >
                        {project.name}
                      </Link>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-md">
                      {project.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-6 shrink-0">
                    {/* Progress Bar */}
                    <div className="w-32 flex flex-col gap-1">
                      <div className="flex justify-between text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        <span>Progress</span>
                        <span>{project.progressPercentage}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all duration-300"
                          style={{ width: `${project.progressPercentage}%` }}
                        />
                      </div>
                    </div>

                    <Link to={ROUTES.PROJECT_DETAIL(project.id)}>
                      <Button variant="outline" size="sm">
                        Open Board
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Upcoming Tasks Column */}
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader className="py-4">
              <CardTitle>Upcoming Deadlines</CardTitle>
              <CardDescription>High priority tasks assigned to you</CardDescription>
            </CardHeader>
            <CardContent className="p-4 flex flex-col gap-3">
              {UPCOMING_TASKS_MOCK.map((task) => {
                const daysInfo = getDaysRemaining(task.dueDate || '');
                return (
                  <div
                    key={task.id}
                    className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex flex-col gap-2 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h5 className="text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug">
                        {task.title}
                      </h5>
                      {getPriorityBadge(task.priority)}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                      <span className="flex items-center gap-1 font-medium">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {formatDate(task.dueDate || '')}
                      </span>
                      <span
                        className={
                          daysInfo.isOverdue
                            ? 'text-red-600 font-semibold'
                            : 'text-slate-500 dark:text-slate-400'
                        }
                      >
                        {daysInfo.text}
                      </span>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Project Modal */}
      <ProjectModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmitProject={handleCreateProject}
      />
    </PageContainer>
  );
};
