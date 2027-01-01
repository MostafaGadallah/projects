import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { eventsApi } from '../../api/events.api';
import { categoriesApi } from '../../api/categories.api';
import { Category, EventItem } from '../../types';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Button } from '../../components/common/Button';
import { Spinner } from '../../components/common/Spinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { ArrowLeft, Save } from 'lucide-react';

const eventFormSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  location: z.string().min(3, 'Location is required'),
  capacity: z.coerce.number().int().positive('Capacity must be a positive integer'),
  categoryId: z.string().min(1, 'Category is required'),
});

type EventFormData = z.infer<typeof eventFormSchema>;

export const EditEventPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<EventFormData>({
    resolver: zodResolver(eventFormSchema) as any,
  });

  useEffect(() => {
    const init = async () => {
      if (!id) return;
      try {
        setIsLoading(true);
        const [cats, ev] = await Promise.all([categoriesApi.list(), eventsApi.getById(id)]);
        setCategories(cats);
        setValue('title', ev.title);
        setValue('description', ev.description);
        setValue('location', ev.location);
        setValue('capacity', ev.capacity);
        setValue('categoryId', ev.categoryId);
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to load event details');
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, [id, setValue]);

  const onSubmit = async (data: EventFormData) => {
    if (!id) return;
    try {
      setErrorMsg(null);
      setIsSubmitting(true);
      await eventsApi.update(id, data);
      navigate('/organizer/events');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update event');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) return <Spinner label="Loading event configuration..." />;

  return (
    <div style={{ maxWidth: '680px', margin: '0 auto' }} className="flex flex-col gap-6">
      <Link to="/organizer/events" className="link-row inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-indigo-600">
        <ArrowLeft size={16} /> Back to My Events
      </Link>

      <div className="card p-8 shadow-md">
        <h1 className="text-xl font-extrabold text-slate-900 border-b border-slate-200 pb-4 mb-6">
          Edit Event Details
        </h1>

        {errorMsg && <ErrorAlert message={errorMsg} />}

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Input
            label="Event Title"
            error={errors.title?.message}
            {...register('title')}
          />

          <Select
            label="Category"
            options={[
              { value: '', label: '-- Select Category --' },
              ...categories.map((c) => ({ value: c.id, label: c.name })),
            ]}
            error={errors.categoryId?.message}
            {...register('categoryId')}
          />

          <div className="input-group">
            <label htmlFor="editeventpage-capacity" className="label">Description</label>
            <textarea id="editeventpage-capacity"
              className={`textarea ${errors.description ? 'input-error' : ''}`}
              rows={4}
              {...register('description')}
            />
            {errors.description && <span className="error-text">{errors.description.message}</span>}
          </div>

          <Input
            label="Location / Venue"
            error={errors.location?.message}
            {...register('location')}
          />

          <Input
            label="Maximum Capacity"
            type="number"
            min={1}
            error={errors.capacity?.message}
            {...register('capacity')}
          />

          <div className="flex gap-3 pt-4 border-t border-slate-200">
            <Link to="/organizer/events" className="btn btn-secondary w-full text-center">
              Cancel
            </Link>
            <Button type="submit" variant="primary" isLoading={isSubmitting} className="w-full">
              <Save size={18} /> Save Changes
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
