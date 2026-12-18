import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { MainLayout } from '../../components/layout/MainLayout';
import { Avatar } from '../../components/common/Avatar';
import { Button } from '../../components/common/Button';
import { EditProfileModal } from '../../components/profile/EditProfileModal';
import { userApi } from '../../services/userApi';
import { followApi } from '../../services/followApi';
import { useAuth } from '../../context/AuthContext';
import type { User } from '../../types';
import { Edit3, UserPlus, UserCheck, Calendar } from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const { user: currentUser, updateUser } = useAuth();

  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [isFollowing, setIsFollowing] = useState<boolean>(false);
  const [followersCount, setFollowersCount] = useState<number>(0);
  const [isFollowLoading, setIsFollowLoading] = useState<boolean>(false);

  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isOwnProfile = currentUser?.username.toLowerCase() === username?.toLowerCase();

  useEffect(() => {
    if (!username) return;

    const fetchProfile = async () => {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const u = await userApi.getProfile(username);
        setProfileUser(u);
        setFollowersCount(u.followersCount || 0);

        // Check relationship status if not own profile
        if (currentUser && u.id !== currentUser.id) {
          try {
            const { following } = await followApi.getFollowing(currentUser.id, 1, 100);
            const exists = following.some((f) => f.id === u.id);
            setIsFollowing(exists);
          } catch (_e) {}
        }
      } catch (err: any) {
        setErrorMsg(err.response?.data?.error?.message || 'User profile not found.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [username, currentUser?.id]);

  const handleFollowToggle = async () => {
    if (!profileUser || isFollowLoading) return;
    setIsFollowLoading(true);

    const prevFollowing = isFollowing;
    const prevCount = followersCount;

    setIsFollowing(!prevFollowing);
    setFollowersCount(prevFollowing ? prevCount - 1 : prevCount + 1);

    try {
      if (prevFollowing) {
        await followApi.unfollowUser(profileUser.id);
      } else {
        await followApi.followUser(profileUser.id);
      }
    } catch (_err) {
      setIsFollowing(prevFollowing);
      setFollowersCount(prevCount);
    } finally {
      setIsFollowLoading(false);
    }
  };

  const handleProfileUpdated = (updatedUser: User) => {
    setProfileUser((prev) => (prev ? { ...prev, ...updatedUser } : updatedUser));
    if (isOwnProfile) {
      updateUser(updatedUser);
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
      });
    } catch (_e) {
      return '';
    }
  };

  return (
    <MainLayout>
      <div className="flex flex-col gap-6 max-w-2xl mx-auto">
        {isLoading && (
          <div className="h-60 bg-zinc-900/50 border border-zinc-800/60 rounded-3xl animate-pulse" />
        )}

        {errorMsg && (
          <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl text-xs text-red-400">
            {errorMsg}
          </div>
        )}

        {profileUser && (
          <>
            {/* Header Card */}
            <div className="bg-zinc-900/80 border border-zinc-800/80 rounded-3xl p-6 shadow-xl flex flex-col gap-5 text-left">
              <div className="flex items-start justify-between gap-4">
                <Avatar src={profileUser.avatarUrl} name={profileUser.displayName} size="xl" />

                <div>
                  {isOwnProfile ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsEditModalOpen(true)}
                    >
                      <Edit3 className="w-3.5 h-3.5 mr-1" />
                      Edit Profile
                    </Button>
                  ) : (
                    <Button
                      variant={isFollowing ? 'secondary' : 'primary'}
                      size="sm"
                      onClick={handleFollowToggle}
                      isLoading={isFollowLoading}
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
              </div>

              {/* Bio & Details */}
              <div className="flex flex-col gap-1">
                <h2 className="text-xl font-extrabold text-zinc-100">{profileUser.displayName}</h2>
                <span className="text-xs text-zinc-400 font-medium">@{profileUser.username}</span>
                {profileUser.bio && (
                  <p className="text-xs text-zinc-300 mt-2 leading-relaxed">{profileUser.bio}</p>
                )}
                <div className="flex items-center gap-1.5 text-xs text-zinc-500 mt-2">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Joined {formatDate(profileUser.createdAt)}</span>
                </div>
              </div>

              {/* Counts Counter Bar */}
              <div className="flex items-center gap-6 pt-4 border-t border-zinc-800/60 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-zinc-100">{profileUser.postsCount || 0}</span>
                  <span className="text-zinc-400">{(profileUser.postsCount || 0) === 1 ? 'Post' : 'Posts'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-zinc-100">{followersCount}</span>
                  <span className="text-zinc-400">{followersCount === 1 ? 'Follower' : 'Followers'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-zinc-100">{profileUser.followingCount || 0}</span>
                  <span className="text-zinc-400">Following</span>
                </div>
              </div>
            </div>

            {/* Edit Profile Modal */}
            {isOwnProfile && currentUser && (
              <EditProfileModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                currentUser={currentUser}
                onProfileUpdated={handleProfileUpdated}
              />
            )}
          </>
        )}
      </div>
    </MainLayout>
  );
};
