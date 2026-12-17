import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { errorMessage } from '../lib/api';
import { homePathFor } from '../lib/permissions';
import { Button, Field, Input } from '../components/ui';

const schema = z.object({
  email: z.string().trim().min(1, 'Enter your email address').email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});

type FormValues = z.infer<typeof schema>;

export function SignInPage() {
  const { user, ready, signIn, sessionExpired, dismissSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  if (ready && user) {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from && from !== '/sign-in' ? from : homePathFor(user.role)} replace />;
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    dismissSessionNotice();
    try {
      const signedIn = await signIn(values.email, values.password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from !== '/sign-in' ? from : homePathFor(signedIn.role), { replace: true });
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
          <h1 className="text-lg font-semibold text-ink-900">Sign in</h1>
          <p className="mt-1 text-sm text-ink-600">Use the account your gym set up for you.</p>

          {sessionExpired ? (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-warning-200 bg-warning-50 px-3 py-2.5 text-sm text-warning-700">
              <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
              <p>Your session ended. Sign in again to continue.</p>
            </div>
          ) : null}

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

            <Field label="Password" htmlFor="password" error={errors.password?.message}>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="Your password"
                aria-invalid={Boolean(errors.password)}
                {...register('password')}
              />
            </Field>

            <Button type="submit" block loading={isSubmitting}>
              {isSubmitting ? 'Signing in' : 'Sign in'}
            </Button>
          </form>
        </div>

        <p className="mt-4 text-center text-sm text-ink-600">
          Setting up a new gym?{' '}
          <Link to="/register" className="font-medium text-brand-700 underline underline-offset-2">
            Create the first account
          </Link>
        </p>
      </div>
    </div>
  );
}
