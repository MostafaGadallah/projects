import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MainLayout } from '../../components/layout/MainLayout';
import { Input } from '../../components/common/Input';
import { Avatar } from '../../components/common/Avatar';
import { Button } from '../../components/common/Button';
import { userApi } from '../../services/userApi';
import { followApi } from '../../services/followApi';
import { useDebounce } from '../../hooks/useDebounce';
import { useAuth } from '../../context/AuthContext';
import type { User } from '../../types';
import { Search, UserPlus, UserCheck } from 'lucide-react';

export const SearchPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [query, setQuery] = useState<string>('');
  const debouncedQuery = useDebounce(query, 300);

  const [results, setResults] = useState<User[]>([]);
  const [followingMap, setFollowingMap] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults([]);
      return;
    }

    const performSearch = async () => {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const { users } = await userApi.searchUsers(debouncedQuery.trim(), 1, 20);
        setResults(users);

        // Fetch relationship state
        if (currentUser) {
          try {
            const { following } = await followApi.getFollowing(currentUser.id, 1, 100);
            const map: Record<string, boolean> = {};
            following.forEach((f) => {
              map[f.id] = true;
            });
            setFollowingMap(map);
          } catch (_e) {}
        }
      } catch (err: any) {
        setErrorMsg(err.response?.data?.error?.message || 'Search failed.');
      } finally {
        setIsLoading(false);
      }
    };

    performSearch();
  }, [debouncedQuery, currentUser]);

  const handleFollowToggle = async (targetUser: User) => {
    const isCurrentlyFollowing = !!followingMap[targetUser.id];
    setFollowingMap((prev) => ({ ...prev, [targetUser.id]: !isCurrentlyFollowing }));

    try {
      if (isCurrentlyFollowing) {
        await followApi.unfollowUser(targetUser.id);
      } else {
        await followApi.followUser(targetUser.id);
      }
    } catch (_err) {
      setFollowingMap((prev) => ({ ...prev, [targetUser.id]: isCurrentlyFollowing }));
    }
  };

  return (
    <MainLayout>
      <div className="flex flex-col gap-6 max-w-2xl mx-auto">
        <h2 className="text-xl font-extrabold text-zinc-100 text-left">Search People</h2>

        {/* Search Bar */}
        <div className="relative">
          <Input
            placeholder="Search by username or display name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10"
          />
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Loading Indicator */}
        {isLoading && (
          <div className="py-12 flex justify-center">
            <div className="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Error State */}
        {errorMsg && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-400">
            {errorMsg}
          </div>
        )}

        {/* Results List */}
        {!isLoading && results.length > 0 && (
          <div className="flex flex-col gap-3">
            {results.map((u) => {
              const isSelf = currentUser?.id === u.id;
              const isFollowing = !!followingMap[u.id];

              return (
                <div
                  key={u.id}
                  className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-4 flex items-center justify-between gap-4 text-left"
                >
                  <Link
                    to={`/profile/${u.username}`}
                    className="flex items-center gap-3 overflow-hidden group"
                  >
                    <Avatar src={u.avatarUrl} name={u.displayName} size="md" />
                    <div className="flex flex-col overflow-hidden">
                      <span className="text-sm font-bold text-zinc-100 group-hover:text-purple-400 transition-colors truncate">
                        {u.displayName}
                      </span>
                      <span className="text-xs text-zinc-400 truncate">@{u.username}</span>
                    </div>
                  </Link>

                  {!isSelf && (
                    <Button
                      variant={isFollowing ? 'secondary' : 'primary'}
                      size="sm"
                      onClick={() => handleFollowToggle(u)}
                    >
                      {isFollowing ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5 mr-1 text-purple-400" />
                          Following
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5 mr-1" />
                          Follow
                        </>
                      )}
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* No Results State */}
        {!isLoading && debouncedQuery.trim() !== '' && results.length === 0 && !errorMsg && (
          <div className="py-12 text-center text-xs text-zinc-500">
            No users matching "{debouncedQuery}" found.
          </div>
        )}
      </div>
    </MainLayout>
  );
};
