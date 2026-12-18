import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { errorMessage } from '../lib/api';
import { homePathFor } from '../lib/permissions';
import { Button, Field, Input } from '../components/ui';

const schema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name'),
    email: z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address'),
    password: z.string().min(8, 'Use at least 8 characters'),
    confirmPassword: z.string().min(1, 'Repeat the password'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'The passwords do not match',
  });

type FormValues = z.infer<typeof schema>;

export function RegisterPage() {
  const { user, ready, register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '' },
  });

  if (ready && user) return <Navigate to={homePathFor(user.role)} replace />;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const created = await registerAccount({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
      });
      navigate(homePathFor(created.role), { replace: true });
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <div className="flex min-h-dvh flex-col justify-center bg-surface-50 px-4 py-10">
      <div className="mx-auto w-full max-w-sm">
        <div className="mb-6 flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-brand-600 text-base font-bold text-white">
            G
          </span>
          <div>
            <p className="text-base font-semibold tracking-tight text-ink-900">GymOS</p>
            <p className="text-xs text-ink-500">Gym management</p>
          </div>
        </div>

        <div className="rounded-xl border border-surface-200 bg-surface-0 p-5 sm:p-6">
          <h1 className="text-lg font-semibold text-ink-900">Create an account</h1>
          <p className="mt-1 text-sm text-ink-600">
            The first account on a new install owns the gym. Every account after that starts as
            front desk, and an owner can change the role.
          </p>

          {formError ? (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-danger-200 bg-danger-50 px-3 py-2.5 text-sm text-danger-700"
            >
              <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
              <p>{formError}</p>
            </div>
          ) : null}

          <form className="mt-4 space-y-4" onSubmit={onSubmit} noValidate>
            <Field label="Full name" htmlFor="fullName" error={errors.fullName?.message}>
              <Input
                id="fullName"
                autoComplete="name"
                placeholder="Your name"
                aria-invalid={Boolean(errors.fullName)}
                {...register('fullName')}
              />
            </Field>

            <Field label="Email" htmlFor="email" error={errors.email?.message}>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                placeholder="you@gym.local"
                aria-invalid={Boolean(errors.email)}
                {...register('email')}
              />
            </Field>

            <Field
              label="Password"
              htmlFor="password"
              error={errors.password?.message}
              hint="At least 8 characters."
            >
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.password)}
                {...register('password')}
              />
            </Field>

            <Field
              label="Repeat password"
              htmlFor="confirmPassword"
              error={errors.confirmPassword?.message}
            >
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.confirmPassword)}
                {...register('confirmPassword')}
              />
            </Field>

            <Button type="submit" block loading={isSubmitting}>
              {isSubmitting ? 'Creating account' : 'Create account'}
            </Button>
          </form>
        </div>

        <p className="mt-4 text-center text-sm text-ink-600">
          Already have an account?{' '}
          <Link to="/sign-in" className="font-medium text-brand-700 underline underline-offset-2">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
