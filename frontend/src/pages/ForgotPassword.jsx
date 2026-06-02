import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { authApi } from '@/services/api';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { CheckCircle2, Mail } from '@/components/icons';

const schema = z.object({ email: z.string().email() });

export default function ForgotPassword() {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data) => {
    try {
      await authApi.forgotPassword(data.email);
    } catch (_) { /* Always show success to prevent enumeration */ }
    finally { setSent(true); }
  };

  if (sent) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 py-12 bg-gray-50 dark:bg-gray-950">
        <div className="w-full max-w-md text-center card p-8">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-3" strokeWidth={1.5} />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Check your email</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            If that email exists in our system, we sent a password reset link.
          </p>
          <Link to="/login" className="text-sm text-primary-800 dark:text-primary-300 hover:underline">
            ← Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 py-12 bg-gray-50 dark:bg-gray-950">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Mail className="w-5 h-5 text-gray-400 mx-auto mb-3" strokeWidth={1.5} />
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">Reset your password</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
            Enter your email and we'll send a reset link.
          </p>
        </div>
        <div className="card p-6 sm:p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
            />
            <Button type="submit" variant="primary" className="w-full" loading={isSubmitting}>
              Send reset link
            </Button>
          </form>
          <p className="mt-5 text-center text-sm text-gray-500 dark:text-gray-400">
            <Link to="/login" className="text-primary-800 dark:text-primary-300 hover:underline">
              ← Back to sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
