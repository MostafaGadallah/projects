import React from 'react';
import { Plus } from 'lucide-react';
import { PageContainer } from '@/components/ui/PageContainer';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { RECENT_PROJECTS_MOCK } from '@/constants/mockData';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/constants';

export const ProjectsPlaceholderPage: React.FC = () => {
  return (
    <PageContainer
      title="Projects Directory"
      subtitle="Manage all workspace projects and team boards"
      actions={
        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => alert('Project creation will be implemented in Milestone 4.')}
        >
          New Project
        </Button>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {RECENT_PROJECTS_MOCK.map((project) => (
          <Card key={project.id} hoverable>
            <CardContent className="p-6 flex flex-col justify-between h-full gap-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2 py-0.5 text-xs font-mono font-bold rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {project.key}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">{project.category}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1">
                  {project.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {project.description}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="text-xs text-slate-500">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{project.tasksCount}</span> tasks
                </div>
                <Link to={ROUTES.PROJECT_DETAIL(project.id)}>
                  <Button variant="outline" size="sm">
                    Open Board
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </PageContainer>
  );
};
