import React from 'react';
import { Link } from 'react-router-dom';
import type { Comment } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { commentApi } from '../../services/commentApi';
import { Avatar } from '../common/Avatar';
import { Trash2 } from 'lucide-react';

interface CommentItemProps {
  comment: Comment;
  onCommentDeleted?: (commentId: string) => void;
}

export const CommentItem: React.FC<CommentItemProps> = ({ comment, onCommentDeleted }) => {
  const { user } = useAuth();
  const isOwner = user?.id === comment.author.id;

  const handleDelete = async () => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await commentApi.deleteComment(comment.id);
      if (onCommentDeleted) onCommentDeleted(comment.id);
    } catch (_err) {
      alert('Failed to delete comment');
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
    } catch (_e) {
      return '';
    }
  };

  return (
    <div className="flex gap-3 p-3 bg-zinc-900/40 border border-zinc-800/60 rounded-xl text-left">
      <Link to={`/profile/${comment.author.username}`}>
        <Avatar src={comment.author.avatarUrl} name={comment.author.displayName} size="sm" />
      </Link>
      <div className="flex-1 flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link
              to={`/profile/${comment.author.username}`}
              className="text-xs font-bold text-zinc-200 hover:text-purple-400"
            >
              {comment.author.displayName}
            </Link>
            <span className="text-[11px] text-zinc-500">@{comment.author.username}</span>
            <span className="text-[11px] text-zinc-600">•</span>
            <span className="text-[11px] text-zinc-500">{formatDate(comment.createdAt)}</span>
          </div>

          {isOwner && (
            <button
              onClick={handleDelete}
              className="p-1 text-zinc-500 hover:text-red-400 transition-colors"
              title="Delete Comment"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <p className="text-xs text-zinc-300 leading-relaxed break-words">{comment.content}</p>
      </div>
    </div>
  );
};
