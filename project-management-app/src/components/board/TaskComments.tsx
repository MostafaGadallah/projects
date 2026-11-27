import React, { useState, useEffect, useCallback } from 'react';
import { Send, Trash2, MessageSquare } from 'lucide-react';
import type { TaskComment } from '@/types';
import { commentMockService } from '@/services/mock/commentMockService';
import { Button } from '@/components/ui/Button';
import { LoadingState } from '@/components/common/LoadingState';
import { formatDate } from '@/utils/formatters';

export interface TaskCommentsProps {
  taskId: string;
  onCommentsCountChange?: (count: number) => void;
}

export const TaskComments: React.FC<TaskCommentsProps> = ({ taskId, onCommentsCountChange }) => {
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [newCommentText, setNewCommentText] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const fetchComments = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await commentMockService.getCommentsByTaskId(taskId);
      setComments(data);
      onCommentsCountChange?.(data.length);
    } catch {
      setComments([]);
    } finally {
      setIsLoading(false);
    }
  }, [taskId, onCommentsCountChange]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;
    setIsSubmitting(true);
    try {
      const added = await commentMockService.addComment(taskId, newCommentText.trim());
      const updated = [...comments, added];
      setComments(updated);
      setNewCommentText('');
      onCommentsCountChange?.(updated.length);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to post comment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await commentMockService.deleteComment(commentId);
      const updated = comments.filter((c) => c.id !== commentId);
      setComments(updated);
      onCommentsCountChange?.(updated.length);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete comment');
    }
  };

  if (isLoading) {
    return <LoadingState message="Loading discussion..." />;
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Comments List */}
      <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
        {comments.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
            No comments yet. Start the conversation below.
          </div>
        ) : (
          comments.map((comment) => (
            <div
              key={comment.id}
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 flex flex-col gap-1 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {comment.userName}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-400">
                    {formatDate(comment.createdAt)}
                  </span>
                  <button
                    onClick={() => handleDeleteComment(comment.id)}
                    className="text-slate-400 hover:text-red-600 dark:hover:text-red-400 p-0.5 rounded"
                    aria-label="Delete comment"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                {comment.content}
              </p>
            </div>
          ))
        )}
      </div>

      {/* Add Comment Form */}
      <form onSubmit={handleAddComment} className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
        <input
          type="text"
          placeholder="Write a comment..."
          value={newCommentText}
          onChange={(e) => setNewCommentText(e.target.value)}
          className="flex-1 h-9 px-3 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <Button
          type="submit"
          variant="primary"
          size="sm"
          disabled={isSubmitting || !newCommentText.trim()}
          leftIcon={<Send className="w-3.5 h-3.5" />}
        >
          Send
        </Button>
      </form>
    </div>
  );
};
