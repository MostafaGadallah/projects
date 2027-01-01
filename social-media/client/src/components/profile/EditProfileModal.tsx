import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { userApi } from '../../services/userApi';
import type { User } from '../../types';

const editProfileSchema = z.object({
  displayName: z.string().min(1, 'Display name is required').max(50, 'Cannot exceed 50 chars'),
  bio: z.string().max(300, 'Bio cannot exceed 300 characters').optional(),
  avatarUrl: z.string().url('Must be a valid URL').or(z.literal('')).optional(),
});

type EditProfileFormValues = z.infer<typeof editProfileSchema>;

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onProfileUpdated: (updatedUser: User) => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onProfileUpdated,
}) => {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EditProfileFormValues>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      displayName: currentUser.displayName,
      bio: currentUser.bio || '',
      avatarUrl: currentUser.avatarUrl || '',
    },
  });

  const onSubmit = async (values: EditProfileFormValues) => {
    try {
      setErrorMsg(null);
      const updated = await userApi.updateProfile({
        displayName: values.displayName,
        bio: values.bio && values.bio.trim() !== '' ? values.bio.trim() : null,
        avatarUrl: values.avatarUrl && values.avatarUrl.trim() !== '' ? values.avatarUrl.trim() : null,
      });
      onProfileUpdated(updated);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Failed to update profile.');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Profile">
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        {errorMsg && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-400">
            {errorMsg}
          </div>
        )}

        <Input
          label="Display Name"
          {...register('displayName')}
          error={errors.displayName?.message}
        />

        <div className="flex flex-col gap-1.5 text-left">
          <label htmlFor="editprofilemodal-avatarUrl" className="text-xs font-semibold text-zinc-300 tracking-wide uppercase">Bio</label>
          <textarea id="editprofilemodal-avatarUrl"
            rows={3}
            placeholder="Tell us about yourself..."
            className="w-full px-3.5 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-500 text-sm focus:outline-none focus:border-purple-500/80"
            {...register('bio')}
          />
          {errors.bio && <span className="text-xs text-red-400">{errors.bio.message}</span>}
        </div>

        <Input
          label="Avatar Image URL"
          placeholder="https://example.com/avatar.jpg"
          {...register('avatarUrl')}
          error={errors.avatarUrl?.message}
        />

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
};
