import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { columnSchema, type ColumnFormData } from '@/lib/schemas';
import type { Column } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export interface ColumnModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitColumn: (data: ColumnFormData) => Promise<void>;
  initialData?: Column | null;
}

export const ColumnModal: React.FC<ColumnModalProps> = ({
  isOpen,
  onClose,
  onSubmitColumn,
  initialData,
}) => {
  const isEditing = !!initialData;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ColumnFormData>({
    resolver: zodResolver(columnSchema),
    defaultValues: {
      title: '',
    },
  });

  useEffect(() => {
    if (initialData) {
      reset({ title: initialData.title });
    } else {
      reset({ title: '' });
    }
  }, [initialData, reset, isOpen]);

  const handleFormSubmit = async (data: ColumnFormData) => {
    await onSubmitColumn(data);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Rename Column' : 'Add New Column'}
      description={
        isEditing
          ? 'Update the title of this board column.'
          : 'Create a new stage column for your project Kanban workflow.'
      }
      maxWidth="sm"
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4" noValidate>
        <Input
          label="Column Title"
          placeholder="e.g. Ready for QA"
          error={errors.title?.message}
          {...register('title')}
        />

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" isLoading={isSubmitting}>
            {isEditing ? 'Save Changes' : 'Create Column'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
