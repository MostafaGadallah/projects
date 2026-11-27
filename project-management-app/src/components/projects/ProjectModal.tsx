import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { projectSchema, type ProjectFormData } from '@/lib/schemas';
import type { Project } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export interface ProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitProject: (data: ProjectFormData) => Promise<void>;
  initialData?: Project | null;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({
  isOpen,
  onClose,
  onSubmitProject,
  initialData,
}) => {
  const isEditing = !!initialData;

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProjectFormData>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: '',
      key: '',
      description: '',
      category: 'Engineering',
    },
  });

  const projectName = watch('name');

  // Auto-suggest project key from name if not manually edited
  useEffect(() => {
    if (!isEditing && projectName && projectName.length >= 2) {
      const suggestedKey = projectName
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 4)
        .toUpperCase();
      if (suggestedKey.length >= 2) {
        setValue('key', suggestedKey, { shouldValidate: true });
      }
    }
  }, [projectName, isEditing, setValue]);

  useEffect(() => {
    if (initialData) {
      reset({
        name: initialData.name,
        key: initialData.key,
        description: initialData.description || '',
        category: initialData.category,
      });
    } else {
      reset({
        name: '',
        key: '',
        description: '',
        category: 'Engineering',
      });
    }
  }, [initialData, reset, isOpen]);

  const handleFormSubmit = async (data: ProjectFormData) => {
    await onSubmitProject(data);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Project' : 'Create New Project'}
      description={
        isEditing
          ? 'Update workspace project metadata and settings.'
          : 'Setup a new project space for your team to track tasks and boards.'
      }
      maxWidth="md"
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4" noValidate>
        <Input
          label="Project Name"
          placeholder="e.g. Mobile App v2.0"
          error={errors.name?.message}
          {...register('name')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Project Key"
            placeholder="e.g. MOB"
            helperText="Short prefix for task IDs (2-5 uppercase chars)"
            error={errors.key?.message}
            {...register('key')}
          />

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="project-category"
              className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300"
            >
              Category
            </label>
            <select
              id="project-category"
              className="w-full h-10 px-3 py-2 text-sm rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              {...register('category')}
            >
              <option value="Engineering">Engineering</option>
              <option value="Product Design">Product Design</option>
              <option value="DevOps">DevOps</option>
              <option value="Marketing">Marketing</option>
              <option value="Operations">Operations</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="project-description"
            className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300"
          >
            Description (Optional)
          </label>
          <textarea
            id="project-description"
            rows={3}
            placeholder="Briefly describe the goals and scope of this project..."
            className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            {...register('description')}
          />
          {errors.description && (
            <p className="text-xs text-red-600 dark:text-red-400 font-medium">
              {errors.description.message}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" isLoading={isSubmitting}>
            {isEditing ? 'Save Changes' : 'Create Project'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
