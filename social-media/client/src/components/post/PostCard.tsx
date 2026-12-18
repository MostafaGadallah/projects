import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Post } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { postApi } from '../../services/postApi';
import { Avatar } from '../common/Avatar';
import { Heart, MessageSquare, Trash2, Edit2, MoreVertical } from 'lucide-react';

interface PostCardProps {
  post: Post;
  onPostDeleted?: (postId: string) => void;
  onPostUpdated?: (updatedPost: Post) => void;
}

export const PostCard: React.FC<PostCardProps> = ({ post, onPostDeleted, onPostUpdated }) => {
  const { user } = useAuth();
  const [isLiked, setIsLiked] = useState<boolean>(post.isLikedByCurrentUser);
  const [likeCount, setLikeCount] = useState<number>(post.likeCount);
  const [isLiking, setIsLiking] = useState<boolean>(false);

  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editContent, setEditContent] = useState<string>(post.content);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [showMenu, setShowMenu] = useState<boolean>(false);

  const isOwner = user?.id === post.author.id;

  const handleLikeToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isLiking) return;
    setIsLiking(true);

    const prevLiked = isLiked;
    const prevCount = likeCount;

    // Optimistic UI update
    setIsLiked(!prevLiked);
    setLikeCount(prevLiked ? prevCount - 1 : prevCount + 1);

    try {
      if (prevLiked) {
        const res = await postApi.unlikePost(post.id);
        setIsLiked(res.isLiked);
        setLikeCount(res.likeCount);
      } else {
        const res = await postApi.likePost(post.id);
        setIsLiked(res.isLiked);
        setLikeCount(res.likeCount);
      }
    } catch (_error) {
      // Revert optimistic UI on error
      setIsLiked(prevLiked);
      setLikeCount(prevCount);
    } finally {
      setIsLiking(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    try {
      await postApi.deletePost(post.id);
      if (onPostDeleted) onPostDeleted(post.id);
    } catch (_err) {
      alert('Failed to delete post.');
    }
  };

  const handleSaveEdit = async () => {
    if (!editContent.trim()) return;
    setIsSaving(true);
    try {
      const updated = await postApi.updatePost(post.id, { content: editContent });
      setIsEditing(false);
      setShowMenu(false);
      if (onPostUpdated) onPostUpdated(updated);
    } catch (_err) {
      alert('Failed to update post.');
    } finally {
      setIsSaving(false);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch (_e) {
      return '';
    }
  };

  return (
    <article className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-4 md:p-5 shadow-md hover:border-zinc-700/80 transition-all duration-150 flex flex-col gap-3">
      {/* Card Header */}
      <div className="flex items-center justify-between">
        <Link
          to={`/profile/${post.author.username}`}
          className="flex items-center gap-3 group overflow-hidden min-h-11"
        >
          <Avatar src={post.author.avatarUrl} name={post.author.displayName} size="md" />
          <div className="flex flex-col text-left overflow-hidden">
            <span className="text-sm font-bold text-zinc-100 group-hover:text-purple-400 transition-colors truncate">
              {post.author.displayName}
            </span>
            <div className="flex items-center gap-1.5 text-xs text-zinc-500">
              <span className="truncate">@{post.author.username}</span>
              <span>•</span>
              <span>{formatDate(post.createdAt)}</span>
            </div>
          </div>
        </Link>

        {/* Owner Menu Dropdown */}
        {isOwner && (
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              aria-label="Post options"
              className="w-11 h-11 inline-flex items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {showMenu && (
              <div className="absolute right-0 top-8 z-20 w-36 bg-zinc-900 border border-zinc-800 rounded-xl shadow-xl p-1 flex flex-col gap-0.5">
                <button
                  onClick={() => {
                    setIsEditing(true);
                    setShowMenu(false);
                  }}
                  className="flex items-center gap-2 w-full px-3 py-2 text-xs font-medium text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800 rounded-lg text-left"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit Post
                </button>
                <button
                  onClick={handleDelete}
                  className="flex items-center gap-2 w-full px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-500/10 rounded-lg text-left"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Post
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Editing State */}
      {isEditing ? (
        <div className="flex flex-col gap-2 pt-1">
          <textarea
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            rows={3}
            className="w-full p-3 bg-zinc-950 border border-purple-500/50 rounded-xl text-sm text-zinc-100 focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setIsEditing(false)}
              className="px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveEdit}
              disabled={isSaving}
              className="px-3 py-1.5 text-xs font-medium bg-purple-600 hover:bg-purple-700 text-white rounded-lg"
            >
              {isSaving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      ) : (
        /* Post Content Body */
        <div className="text-sm text-zinc-200 leading-relaxed text-left whitespace-pre-line break-words">
          {post.content}
        </div>
      )}

      {/* Image attachment if exists */}
      {post.imageUrl && !isEditing && (
        <div className="mt-1 rounded-xl overflow-hidden border border-zinc-800 max-h-96">
          <img
            src={post.imageUrl}
            alt="Post media attachment"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Footer Actions */}
      <div className="flex items-center gap-6 pt-2 text-xs font-medium text-zinc-400 border-t border-zinc-800/60">
        {/* Like Button */}
        <button
          onClick={handleLikeToggle}
          aria-label={isLiked ? 'Unlike this post' : 'Like this post'}
          className={`flex items-center gap-1.5 min-h-11 -my-1 px-1 rounded-lg transition-colors ${
            isLiked ? 'text-rose-500' : 'hover:text-rose-400'
          }`}
        >
          <Heart className={`w-4 h-4 ${isLiked ? 'fill-rose-500' : ''}`} />
          <span>{likeCount}</span>
        </button>

        {/* Comment Link */}
        <Link
          to={`/posts/${post.id}`}
          className="flex items-center gap-1.5 min-h-11 -my-1 px-1 rounded-lg hover:text-purple-400 transition-colors"
        >
          <MessageSquare className="w-4 h-4" />
          <span>{post.commentCount}</span>
        </Link>
      </div>
    </article>
  );
};
