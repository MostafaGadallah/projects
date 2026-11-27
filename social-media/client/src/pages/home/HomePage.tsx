import React, { useState, useEffect } from 'react';
import { MainLayout } from '../../components/layout/MainLayout';
import { CreatePost } from '../../components/post/CreatePost';
import { PostCard } from '../../components/post/PostCard';
import { postApi } from '../../services/postApi';
import type { Post, PaginationMeta } from '../../types';
import { Button } from '../../components/common/Button';
import { RefreshCw, AlertCircle } from 'lucide-react';

export const HomePage: React.FC = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchFeed = async (pageNum: number, isInitial: boolean = false) => {
    if (isInitial) setIsLoading(true);
    else setIsLoadingMore(true);

    setErrorMsg(null);
    try {
      const { posts: newPosts, pagination: meta } = await postApi.getFeed(pageNum, 10);
      if (pageNum === 1) {
        setPosts(newPosts);
      } else {
        setPosts((prev) => [...prev, ...newPosts]);
      }
      setPagination(meta);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to load feed.');
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchFeed(1, true);
  }, []);

  const handlePostCreated = (newPost: Post) => {
    setPosts((prev) => [newPost, ...prev]);
  };

  const handlePostDeleted = (deletedId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== deletedId));
  };

  const handlePostUpdated = (updatedPost: Post) => {
    setPosts((prev) => prev.map((p) => (p.id === updatedPost.id ? updatedPost : p)));
  };

  const handleLoadMore = () => {
    if (pagination && page < pagination.totalPages) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchFeed(nextPage, false);
    }
  };

  return (
    <MainLayout>
      <div className="flex flex-col gap-6 max-w-2xl mx-auto">
        {/* Create Post Widget */}
        <CreatePost onPostCreated={handlePostCreated} />

        {/* Error State */}
        {errorMsg && (
          <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-center justify-between text-sm text-red-400">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              onClick={() => fetchFeed(1, true)}
              className="p-1.5 hover:bg-red-500/20 rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Loading Skeleton */}
        {isLoading && (
          <div className="flex flex-col gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-44 bg-zinc-900/50 border border-zinc-800/60 rounded-2xl animate-pulse"
              />
            ))}
          </div>
        )}

        {/* Feed Posts List */}
        {!isLoading && posts.length > 0 && (
          <div className="flex flex-col gap-4">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onPostDeleted={handlePostDeleted}
                onPostUpdated={handlePostUpdated}
              />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && posts.length === 0 && !errorMsg && (
          <div className="py-12 px-4 bg-zinc-900/40 border border-zinc-800/60 rounded-2xl text-center flex flex-col items-center gap-2">
            <h3 className="text-base font-bold text-zinc-200">No posts in feed</h3>
            <p className="text-xs text-zinc-400 max-w-xs">
              Follow users or publish your first post to populate your feed!
            </p>
          </div>
        )}

        {/* Load More Pagination Button */}
        {pagination && page < pagination.totalPages && (
          <div className="flex justify-center pt-2">
            <Button
              variant="secondary"
              onClick={handleLoadMore}
              isLoading={isLoadingMore}
              size="sm"
            >
              Load More Posts
            </Button>
          </div>
        )}
      </div>
    </MainLayout>
  );
};
