import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { UserPlus, ShoppingBag, Lock, Mail, User as UserIcon, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type RegisterFormData = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const { register: registerAuth } = useAuth();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterFormData) => {
    try {
      setErrorMsg(null);
      await registerAuth({ name: data.name, email: data.email, password: data.password });
      navigate('/');
    } catch (err: any) {
      setErrorMsg(err.message || 'Registration failed');
    }
  };

  return (
    <div style={{ maxWidth: '440px', margin: '3rem auto 0 auto', width: '100%' }}>
      <div className="card" style={{ padding: '2.5rem 2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ width: '3rem', height: '3rem', borderRadius: 'var(--radius-md)', background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
            <ShoppingBag style={{ width: '1.5rem', height: '1.5rem', color: '#ffffff' }} />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-text)', marginBottom: '0.25rem' }}>Create Account</h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>Join ApexStore for fast checkout and order tracking</p>
        </div>

        {errorMsg && (
          <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: 'var(--radius-md)', padding: '0.875rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.625rem', color: '#FCA5A5', fontSize: '0.875rem' }}>
            <AlertCircle style={{ width: '1.25rem', height: '1.25rem', flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <label htmlFor="registerpage-name" className="input-label">Full Name</label>
            <div style={{ position: 'relative' }}>
              <input id="registerpage-name"
                type="text"
                placeholder="John Doe"
                {...register('name')}
                className="input-field"
                style={{ paddingLeft: '2.5rem' }}
              />
              <UserIcon style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', width: '1rem', height: '1rem', color: 'var(--color-text-dim)' }} />
            </div>
            {errors.name && <p className="input-error">{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="registerpage-email" className="input-label">Email Address</label>
            <div style={{ position: 'relative' }}>
              <input id="registerpage-email"
                type="email"
                placeholder="john@example.com"
                {...register('email')}
                className="input-field"
                style={{ paddingLeft: '2.5rem' }}
              />
              <Mail style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', width: '1rem', height: '1rem', color: 'var(--color-text-dim)' }} />
            </div>
            {errors.email && <p className="input-error">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="registerpage-password" className="input-label">Password</label>
            <div style={{ position: 'relative' }}>
              <input id="registerpage-password"
                type="password"
                placeholder="••••••••"
                {...register('password')}
                className="input-field"
                style={{ paddingLeft: '2.5rem' }}
              />
              <Lock style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', width: '1rem', height: '1rem', color: 'var(--color-text-dim)' }} />
            </div>
            {errors.password && <p className="input-error">{errors.password.message}</p>}
          </div>

          <button type="submit" disabled={isSubmitting} className="btn btn-primary" style={{ width: '100%', padding: '0.75rem', marginTop: '0.5rem' }}>
            <UserPlus style={{ width: '1.125rem', height: '1.125rem' }} />
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <div style={{ borderTop: '1px solid var(--color-border)', marginTop: '1.75rem', paddingTop: '1.25rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--color-link)', fontWeight: 600 }}>
            Log in
          </Link>
        </div>
      </div>
    </div>
  );
};
