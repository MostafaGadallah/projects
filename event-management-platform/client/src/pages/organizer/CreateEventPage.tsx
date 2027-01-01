import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { eventsApi } from '../../api/events.api';
import { categoriesApi } from '../../api/categories.api';
import { Category } from '../../types';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Button } from '../../components/common/Button';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { ArrowLeft, Calendar, PlusCircle } from 'lucide-react';

const eventFormSchema = z
  .object({
    title: z.string().min(3, 'Title must be at least 3 characters'),
    description: z.string().min(10, 'Description must be at least 10 characters'),
    location: z.string().min(3, 'Location is required'),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
    capacity: z.coerce.number().int().positive('Capacity must be a positive integer'),
    categoryId: z.string().min(1, 'Category is required'),
  })
  .refine((data) => new Date(data.endDate) > new Date(data.startDate), {
    message: 'End date must be after start date',
    path: ['endDate'],
  });

type EventFormData = z.infer<typeof eventFormSchema>;

export const CreateEventPage: React.FC = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchCats = async () => {
      try {
        const cats = await categoriesApi.list();
        setCategories(cats);
      } catch (err) {
        // Fallback
      }
    };
    fetchCats();
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EventFormData>({
    resolver: zodResolver(eventFormSchema) as any,
    defaultValues: {
      capacity: 50,
    },
  });

  const onSubmit = async (data: EventFormData) => {
    try {
      setErrorMsg(null);
      setIsSubmitting(true);
      const isoStartDate = new Date(data.startDate).toISOString();
      const isoEndDate = new Date(data.endDate).toISOString();

      await eventsApi.create({
        ...data,
        startDate: isoStartDate,
        endDate: isoEndDate,
      });

      navigate('/organizer/events');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create event');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '680px', margin: '0 auto' }} className="flex flex-col gap-6">
      <Link to="/organizer/events" className="link-row inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-indigo-600">
        <ArrowLeft size={16} /> Back to My Events
      </Link>

      <div className="card p-8 shadow-md">
        <div className="flex items-center gap-3 border-b border-slate-200 pb-4 mb-6">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
            <Calendar size={24} />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Create New Event</h1>
            <p className="text-xs text-slate-500">Configure event details and save as DRAFT prior to publication</p>
          </div>
        </div>

        {errorMsg && <ErrorAlert message={errorMsg} />}

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Input
            label="Event Title"
            placeholder="e.g. Annual AI & Tech Summit 2026"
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
            <label htmlFor="createeventpage-capacity" className="label">Description</label>
            <textarea id="createeventpage-capacity"
              className={`textarea ${errors.description ? 'input-error' : ''}`}
              rows={4}
              placeholder="Detailed agenda, keynotes, and schedule description..."
              {...register('description')}
            />
            {errors.description && <span className="error-text">{errors.description.message}</span>}
          </div>

          <Input
            label="Location / Venue"
            placeholder="e.g. San Francisco Convention Center or Zoom Link"
            error={errors.location?.message}
            {...register('location')}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Start Date & Time"
              type="datetime-local"
              error={errors.startDate?.message}
              {...register('startDate')}
            />

            <Input
              label="End Date & Time"
              type="datetime-local"
              error={errors.endDate?.message}
              {...register('endDate')}
            />
          </div>

          <Input
            label="Maximum Capacity (Total Seats)"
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
              <PlusCircle size={18} /> Create Event Draft
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
