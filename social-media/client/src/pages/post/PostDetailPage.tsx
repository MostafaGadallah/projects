import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MainLayout } from '../../components/layout/MainLayout';
import { PostCard } from '../../components/post/PostCard';
import { CreateComment } from '../../components/comment/CreateComment';
import { CommentItem } from '../../components/comment/CommentItem';
import { postApi } from '../../services/postApi';
import { commentApi } from '../../services/commentApi';
import type { Post, Comment, PaginationMeta } from '../../types';
import { ArrowLeft, MessageSquare } from 'lucide-react';
import { Button } from '../../components/common/Button';

export const PostDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingComments, setIsLoadingComments] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    const fetchPostDetails = async () => {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const postData = await postApi.getPost(id);
        setPost(postData);

        const { comments: commentList, pagination: meta } = await commentApi.getComments(id, 1, 10);
        setComments(commentList);
        setPagination(meta);
      } catch (err: any) {
        setErrorMsg(err.response?.data?.error?.message || 'Failed to load post details.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchPostDetails();
  }, [id]);

  const handleCommentAdded = (newComment: Comment) => {
    setComments((prev) => [...prev, newComment]);
    if (post) {
      setPost({ ...post, commentCount: post.commentCount + 1 });
    }
  };

  const handleCommentDeleted = (commentId: string) => {
    setComments((prev) => prev.filter((c) => c.id !== commentId));
    if (post) {
      setPost({ ...post, commentCount: Math.max(0, post.commentCount - 1) });
    }
  };

  const handleLoadMoreComments = async () => {
    if (!id || !pagination || page >= pagination.totalPages) return;
    const nextPage = page + 1;
    setIsLoadingComments(true);
    try {
      const { comments: newComments, pagination: meta } = await commentApi.getComments(id, nextPage, 10);
      setComments((prev) => [...prev, ...newComments]);
      setPagination(meta);
      setPage(nextPage);
    } catch (_err) {
      alert('Failed to load more comments');
    } finally {
      setIsLoadingComments(false);
    }
  };

  return (
    <MainLayout>
      <div className="flex flex-col gap-6 max-w-2xl mx-auto">
        {/* Top Header Back Button */}
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 border border-zinc-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <h2 className="text-lg font-bold text-zinc-100">Post Thread</h2>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="h-44 bg-zinc-900/50 border border-zinc-800/60 rounded-2xl animate-pulse" />
        )}

        {/* Error State */}
        {errorMsg && (
          <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl text-xs text-red-400">
            {errorMsg}
          </div>
        )}

        {/* Post Card */}
        {post && (
          <div className="flex flex-col gap-6">
            <PostCard post={post} />

            {/* Comments Section Container */}
            <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-4 md:p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2 pb-3 border-b border-zinc-800/80 text-sm font-bold text-zinc-200">
                <MessageSquare className="w-4 h-4 text-purple-400" />
                <span>Comments ({post.commentCount})</span>
              </div>

              {/* Add Comment Form */}
              <CreateComment postId={post.id} onCommentAdded={handleCommentAdded} />

              {/* Comment Items List */}
              <div className="flex flex-col gap-3 pt-2">
                {comments.map((comment) => (
                  <CommentItem
                    key={comment.id}
                    comment={comment}
                    onCommentDeleted={handleCommentDeleted}
                  />
                ))}
              </div>

              {/* Empty Comments State */}
              {comments.length === 0 && (
                <div className="py-6 text-center text-xs text-zinc-500">
                  No comments yet. Be the first to start the discussion!
                </div>
              )}

              {/* Load More Comments Button */}
              {pagination && page < pagination.totalPages && (
                <div className="flex justify-center pt-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLoadMoreComments}
                    isLoading={isLoadingComments}
                  >
                    Load More Comments
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
};
