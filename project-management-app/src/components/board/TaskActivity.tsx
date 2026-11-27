import React, { useState, useEffect, useCallback } from 'react';
import { Activity } from 'lucide-react';
import type { TaskActivity as TaskActivityType } from '@/types';
import { activityMockService } from '@/services/mock/activityMockService';
import { LoadingState } from '@/components/common/LoadingState';
import { formatDate } from '@/utils/formatters';

export interface TaskActivityProps {
  taskId: string;
}

export const TaskActivity: React.FC<TaskActivityProps> = ({ taskId }) => {
  const [activities, setActivities] = useState<TaskActivityType[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchActivities = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await activityMockService.getActivitiesByTaskId(taskId);
      setActivities(data);
    } catch {
      setActivities([]);
    } finally {
      setIsLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  if (isLoading) {
    return <LoadingState message="Loading activity history..." />;
  }

  return (
    <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
      {activities.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">
          <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
          No activity logs recorded yet.
        </div>
      ) : (
        activities.map((activity) => (
          <div key={activity.id} className="flex items-start gap-3 text-xs">
            <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 shrink-0" />
            <div className="flex-1">
              <p className="text-slate-700 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {activity.userName}
                </span>{' '}
                {activity.action}
                {activity.details && <span className="text-slate-500 font-mono text-[11px] ml-1">({activity.details})</span>}
              </p>
              <span className="text-[10px] text-slate-400">
                {formatDate(activity.createdAt)}
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  );
};
