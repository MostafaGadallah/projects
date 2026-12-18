import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../../context/AuthContext';
import { postApi } from '../../services/postApi';
import type { Post } from '../../types';
import { Avatar } from '../common/Avatar';
import { Button } from '../common/Button';
import { Image as ImageIcon, Sparkles } from 'lucide-react';

const createPostSchema = z.object({
  content: z
    .string()
    .min(1, 'Post content cannot be empty')
    .max(1000, 'Content cannot exceed 1000 characters'),
  imageUrl: z.string().url('Image URL must be a valid URL').or(z.literal('')).optional(),
});

type CreatePostFormValues = z.infer<typeof createPostSchema>;

interface CreatePostProps {
  onPostCreated: (post: Post) => void;
}

export const CreatePost: React.FC<CreatePostProps> = ({ onPostCreated }) => {
  const { user } = useAuth();
  const [showImageUrlInput, setShowImageUrlInput] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreatePostFormValues>({
    resolver: zodResolver(createPostSchema),
  });

  const contentValue = watch('content') || '';
  const remainingChars = 1000 - contentValue.length;

  const onSubmit = async (values: CreatePostFormValues) => {
    try {
      setErrorMsg(null);
      const newPost = await postApi.createPost({
        content: values.content,
        imageUrl: values.imageUrl && values.imageUrl.trim() !== '' ? values.imageUrl : undefined,
      });
      reset();
      setShowImageUrlInput(false);
      onPostCreated(newPost);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to create post');
    }
  };

  if (!user) return null;

  return (
    <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 md:p-5 shadow-lg flex flex-col gap-3">
      {errorMsg && (
        <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-400">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3">
        <div className="flex gap-3">
          <Avatar src={user.avatarUrl} name={user.displayName} size="md" />
          <div className="flex-1 flex flex-col gap-2">
            <textarea
              placeholder="What's happening?"
              rows={3}
              className="w-full bg-transparent border-none text-zinc-100 placeholder-zinc-500 text-sm focus:outline-none resize-none"
              {...register('content')}
            />

            {showImageUrlInput && (
              <input
                type="text"
                placeholder="Paste optional image URL..."
                className="w-full px-3 py-1.5 bg-zinc-950/80 border border-zinc-800 rounded-lg text-xs text-zinc-200 focus:outline-none focus:border-purple-500/50"
                {...register('imageUrl')}
              />
            )}
          </div>
        </div>

        {errors.content && (
          <span className="text-xs text-red-400 pl-12">{errors.content.message}</span>
        )}
        {errors.imageUrl && (
          <span className="text-xs text-red-400 pl-12">{errors.imageUrl.message}</span>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-zinc-800/80">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowImageUrlInput(!showImageUrlInput)}
              className={`min-h-11 px-2.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
                showImageUrlInput
                  ? 'bg-purple-600/20 text-purple-400'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              <span>Image</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`text-xs font-mono ${
                remainingChars < 50 ? 'text-amber-400 font-bold' : 'text-zinc-500'
              }`}
            >
              {remainingChars}
            </span>

            <Button type="submit" size="sm" isLoading={isSubmitting}>
              <Sparkles className="w-3.5 h-3.5 mr-1" />
              Post
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};
