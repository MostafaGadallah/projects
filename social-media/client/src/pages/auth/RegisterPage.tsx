import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Sparkles, AlertCircle } from 'lucide-react';

const registerSchema = z.object({
  email: z.string().email('Invalid email address format'),
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username cannot exceed 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  displayName: z.string().min(1, 'Display name is required').max(50, 'Display name too long'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const { register: registerAuth } = useAuth();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      setErrorMsg(null);
      await registerAuth(values);
      navigate('/');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || 'Registration failed. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-zinc-900/90 border border-zinc-800 rounded-3xl p-8 shadow-2xl flex flex-col gap-6 backdrop-blur-xl">
        {/* Header */}
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="p-3 bg-purple-600/10 border border-purple-500/30 rounded-2xl mb-1">
            <Sparkles className="w-8 h-8 text-purple-400" />
          </div>
          <h2 className="text-2xl font-bold text-zinc-100">Create your account</h2>
          <p className="text-sm text-zinc-400">Join Pulse social platform today</p>
        </div>

        {/* Global Error Banner */}
        {errorMsg && (
          <div className="p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-2.5 text-sm text-red-400">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Input
            label="Email Address"
            type="email"
            placeholder="you@example.com"
            {...register('email')}
            error={errors.email?.message}
          />

          <Input
            label="Username"
            placeholder="username"
            {...register('username')}
            error={errors.username?.message}
          />

          <Input
            label="Display Name"
            placeholder="Your Name"
            {...register('displayName')}
            error={errors.displayName?.message}
          />

          <Input
            label="Password"
            type="password"
            placeholder="At least 8 characters"
            {...register('password')}
            error={errors.password?.message}
          />

          <Button type="submit" isLoading={isSubmitting} size="lg" className="w-full mt-2">
            Register Account
          </Button>
        </form>

        {/* Footer Link */}
        <div className="text-center text-sm text-zinc-400 pt-2 border-t border-zinc-800/80">
          Already have an account?{' '}
          <Link to="/login" className="text-purple-400 hover:underline font-semibold">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
};
