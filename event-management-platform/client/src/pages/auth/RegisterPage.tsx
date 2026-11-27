import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../../context/AuthContext';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Button } from '../../components/common/Button';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { UserPlus, Calendar } from 'lucide-react';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['ATTENDEE', 'ORGANIZER']),
});

type RegisterFormData = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const { register: registerAuth } = useAuth();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: 'ATTENDEE',
    },
  });

  const onSubmit = async (data: RegisterFormData) => {
    try {
      setErrorMsg(null);
      setIsSubmitting(true);
      const user = await registerAuth(data);
      if (user.role === 'ORGANIZER') {
        navigate('/organizer');
      } else {
        navigate('/');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Registration failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '480px', margin: '2rem auto' }}>
      <div className="card shadow-lg p-8">
        <div className="flex flex-col items-center mb-6 text-center">
          <div style={{ padding: '0.75rem', backgroundColor: '#eef2ff', borderRadius: '50%', color: '#4f46e5', marginBottom: '1rem' }}>
            <Calendar size={32} />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a' }}>Create your account</h2>
          <p style={{ fontSize: '0.875rem', color: '#64748b' }}>Join EventSync as an attendee or event organizer</p>
        </div>

        {errorMsg && <ErrorAlert message={errorMsg} />}

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Input
            label="Full Name"
            placeholder="John Doe"
            error={errors.name?.message}
            {...register('name')}
          />

          <Input
            label="Email Address"
            type="email"
            placeholder="john@example.com"
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Password"
            type="password"
            placeholder="At least 6 characters"
            error={errors.password?.message}
            {...register('password')}
          />

          <Select
            label="I want to register as an"
            options={[
              { value: 'ATTENDEE', label: 'Event Attendee (Browse & Register)' },
              { value: 'ORGANIZER', label: 'Event Organizer (Create & Manage Events)' },
            ]}
            error={errors.role?.message}
            {...register('role')}
          />

          <Button type="submit" variant="primary" size="lg" isLoading={isSubmitting} className="w-full mt-2">
            <UserPlus size={18} />
            Create Account
          </Button>
        </form>

        <div className="mt-6 text-center border-t border-slate-200 pt-4 text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-indigo-600 hover:underline">
            Log in here
          </Link>
        </div>
      </div>
    </div>
  );
};
