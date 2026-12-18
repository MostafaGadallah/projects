import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle } from 'lucide-react';
import { apiPatch, apiPost, errorMessage } from '../lib/api';
import { serverFieldErrors } from '../lib/forms';
import type { Member, Plan } from '../lib/types';
import { useToast } from './Toast';
import { Button, Dialog, Field, Input, Select } from './ui';

const schema = z.object({
  fullName: z.string().trim().min(2, 'Enter at least 2 characters'),
  email: z.string().trim().min(1, 'Enter an email address').email('Enter a valid email address'),
  phone: z
    .string()
    .trim()
    .refine((value) => value === '' || value.length >= 5, 'Use at least 5 characters'),
  status: z.enum(['ACTIVE', 'PAUSED', 'CANCELLED']),
  planId: z.string(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onClose: () => void;
  member?: Member | null;
  plans: Plan[];
  onSaved: (member: Member) => void;
}

export function MemberFormDialog({ open, onClose, member, plans, onSaved }: Props) {
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const isEdit = Boolean(member);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', email: '', phone: '', status: 'ACTIVE', planId: '' },
  });

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    reset({
      fullName: member?.fullName ?? '',
      email: member?.email ?? '',
      phone: member?.phone ?? '',
      status: member?.status ?? 'ACTIVE',
      planId: member?.planId ?? '',
    });
  }, [open, member, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);

    // The create schema has no null for phone, while the update schema uses
    // null to clear it. An empty box therefore means "omit" on create and
    // "clear" on edit.
    const payload = {
      fullName: values.fullName,
      email: values.email,
      ...(values.phone === '' ? (isEdit ? { phone: null } : {}) : { phone: values.phone }),
      status: values.status,
      planId: values.planId === '' ? null : values.planId,
    };

    try {
      const saved = isEdit && member
        ? await apiPatch<Member>(`/members/${member.id}`, payload)
        : await apiPost<Member>('/members', payload);

      toast.success(isEdit ? 'Member updated' : 'Member added');
      onSaved(saved);
      onClose();
    } catch (error) {
      const fieldErrors = serverFieldErrors(error);
      for (const [field, message] of Object.entries(fieldErrors)) {
        if (field === 'fullName' || field === 'email' || field === 'phone' || field === 'status' || field === 'planId') {
          setError(field, { message });
        }
      }
      setFormError(
        Object.keys(fieldErrors).length > 0 ? 'Check the highlighted fields.' : errorMessage(error)
      );
    }
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit member' : 'Add member'}
      description={
        isEdit ? 'Changes are saved straight to the member record.' : 'The member can be added without a plan and given one later.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="member-form" loading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Add member'}
          </Button>
        </>
      }
    >
      <form id="member-form" className="space-y-4" onSubmit={onSubmit} noValidate>
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-danger-200 bg-danger-50 px-3 py-2.5 text-sm text-danger-700"
          >
            <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
            <p>{formError}</p>
          </div>
        ) : null}

        <Field label="Full name" htmlFor="member-name" error={errors.fullName?.message}>
          <Input
            id="member-name"
            autoComplete="off"
            aria-invalid={Boolean(errors.fullName)}
            {...register('fullName')}
          />
        </Field>

        <Field label="Email" htmlFor="member-email" error={errors.email?.message}>
          <Input
            id="member-email"
            type="email"
            autoComplete="off"
            aria-invalid={Boolean(errors.email)}
            {...register('email')}
          />
        </Field>

        <Field
          label="Phone"
          htmlFor="member-phone"
          error={errors.phone?.message}
          hint="Optional. Leave empty if there is no number on file."
        >
          <Input
            id="member-phone"
            type="tel"
            autoComplete="off"
            aria-invalid={Boolean(errors.phone)}
            {...register('phone')}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Status" htmlFor="member-status" error={errors.status?.message}>
            <Select id="member-status" {...register('status')}>
              <option value="ACTIVE">Active</option>
              <option value="PAUSED">Paused</option>
              <option value="CANCELLED">Cancelled</option>
            </Select>
          </Field>

          <Field
            label="Plan"
            htmlFor="member-plan"
            error={errors.planId?.message}
            hint={plans.length === 0 ? 'No plans in use yet.' : undefined}
          >
            <Select id="member-plan" {...register('planId')}>
              <option value="">No plan</option>
              {plans.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {isEdit && member?.status === 'CANCELLED' ? (
          <p className="rounded-lg border border-warning-200 bg-warning-50 px-3 py-2 text-xs text-warning-700">
            Cancelling a member also cancels their open membership.
          </p>
        ) : null}
      </form>
    </Dialog>
  );
}
