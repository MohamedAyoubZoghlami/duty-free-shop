import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { authApi } from '@/services/api';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { Button } from '@/components/ui/Button';
import { CheckCircle2, AlertCircle, Lock } from '@/components/icons';

const schema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');
  const [done, setDone] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data) => {
    try {
      await authApi.resetPassword(token, data.password);
      setDone(true);
      setTimeout(() => navigate('/login'), 1800);
    } catch (err) {
      setError('root', { message: err.response?.data?.error || 'Reset failed. The link may have expired.' });
    }
  };

  if (!token) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 bg-gray-50 dark:bg-gray-950">
        <div className="text-center card p-8 max-w-md">
          <AlertCircle className="w-8 h-8 text-red-600 mx-auto mb-3" strokeWidth={1.5} />
          <p className="text-sm text-gray-900 dark:text-white mb-4">Invalid or missing reset token.</p>
          <Link to="/forgot-password" className="text-sm text-primary-800 dark:text-primary-300 hover:underline">Request a new link</Link>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 bg-gray-50 dark:bg-gray-950">
        <div className="text-center card p-8 max-w-md">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-3" strokeWidth={1.5} />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Password reset</h2>
          <p className="text-sm text-gray-500">Redirecting to sign in…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 py-12 bg-gray-50 dark:bg-gray-950">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Lock className="w-5 h-5 text-gray-400 mx-auto mb-3" strokeWidth={1.5} />
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">Set a new password</h1>
        </div>
        <div className="card p-6 sm:p-8">
          {errors.root && (
            <div className="flex gap-2 px-3 py-2.5 rounded-md mb-5 text-sm bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 text-red-700 dark:text-red-400">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <p>{errors.root.message}</p>
            </div>
          )}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <PasswordInput
              label="New password"
              autoComplete="new-password"
              helper="Minimum 8 characters"
              error={errors.password?.message}
              {...register('password')}
            />
            <PasswordInput
              label="Confirm password"
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />
            <Button type="submit" variant="primary" className="w-full" loading={isSubmitting}>
              Reset password
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
