import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { commentApi } from '../../services/commentApi';
import type { Comment } from '../../types';
import { Avatar } from '../common/Avatar';
import { Send } from 'lucide-react';

interface CreateCommentProps {
  postId: string;
  onCommentAdded: (comment: Comment) => void;
}

export const CreateComment: React.FC<CreateCommentProps> = ({ postId, onCommentAdded }) => {
  const { user } = useAuth();
  const [content, setContent] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const newComment = await commentApi.createComment(postId, { content: content.trim() });
      setContent('');
      onCommentAdded(newComment);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to add comment');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 pt-2">
      {errorMsg && <div className="text-xs text-red-400">{errorMsg}</div>}
      <div className="flex items-center gap-3">
        <Avatar src={user.avatarUrl} name={user.displayName} size="sm" />
        <div className="flex-1 relative">
          <input
            type="text"
            placeholder="Write a comment..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-full text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-purple-500/80 pr-10"
          />
          <button
            type="submit"
            aria-label="Send comment"
            disabled={isSubmitting || !content.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-purple-400 disabled:opacity-40 hover:text-purple-300 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </form>
  );
};
