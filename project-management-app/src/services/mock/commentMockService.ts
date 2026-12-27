import type { TaskComment } from '@/types';
import { createId } from '@/lib/ids';

const STORAGE_KEY = 'planpulse_comments_mock';

function getStoredComments(): TaskComment[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? (JSON.parse(data) as TaskComment[]) : [];
  } catch {
    return [];
  }
}

function setStoredComments(comments: TaskComment[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(comments));
  } catch (error) {
    console.error('Failed to save comments:', error);
  }
}

export const commentMockService = {
  async getCommentsByTaskId(taskId: string): Promise<TaskComment[]> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const comments = getStoredComments();
    return comments.filter((c) => c.taskId === taskId);
  },

  async addComment(taskId: string, content: string, userName = 'Demo User'): Promise<TaskComment> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const comments = getStoredComments();
    const newComment: TaskComment = {
      id: createId('cmt'),
      taskId,
      userId: 'usr-demo-1',
      userName,
      content,
      createdAt: new Date().toISOString(),
    };
    comments.push(newComment);
    setStoredComments(comments);
    return newComment;
  },

  async deleteComment(commentId: string): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 150));
    const comments = getStoredComments();
    const updated = comments.filter((c) => c.id !== commentId);
    setStoredComments(updated);
  },
};
