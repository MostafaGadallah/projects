import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { KanbanSquare } from 'lucide-react';
import { PageContainer } from '@/components/ui/PageContainer';
import { EmptyState } from '@/components/common/EmptyState';
import { RECENT_PROJECTS_MOCK } from '@/constants/mockData';
import { ROUTES } from '@/constants';

export const ProjectDetailPlaceholderPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const project = RECENT_PROJECTS_MOCK.find((p) => p.id === projectId) || RECENT_PROJECTS_MOCK[0];

  return (
    <PageContainer
      title={project ? `${project.name} (${project.key})` : 'Project Board'}
      subtitle={project ? project.description : 'Kanban board and column management view.'}
    >
      <EmptyState
        icon={<KanbanSquare className="w-12 h-12 text-blue-600 dark:text-blue-400" />}
        title="Interactive Kanban Board Coming in Milestone 5 & 8"
        description="Full column customization, card creation, and smooth drag-and-drop powered by @dnd-kit will be implemented in subsequent milestones."
        actionLabel="Return to Dashboard"
        onAction={() => navigate(ROUTES.DASHBOARD)}
      />
    </PageContainer>
  );
};
