import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { Button } from '@/components/ui/Button';
import { AlertCircle, Plane } from '@/components/icons';

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const DEV_ACCOUNTS = [
  { label: 'Admin',    email: 'admin@dutyfree-tunis.com',  password: 'Admin123!' },
  { label: 'Staff',    email: 'staff@dutyfree-tunis.com',  password: 'Staff123!' },
  { label: 'Traveler', email: 'traveler@test.com',         password: 'Traveler123!' },
];

export default function Login() {
  const { t } = useLanguage();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';



  const { register, handleSubmit, setValue, formState: { errors, isSubmitting }, setError } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data) => {
    try {
      await login(data.email, data.password);
      navigate(from, { replace: true });
    } catch (err) {
      // Unverified account → send the user to enter their code instead of showing an error.
      if (err.response?.data?.code === 'EMAIL_NOT_VERIFIED') {
        navigate('/verify-code', { state: { email: data.email } });
        return;
      }
      setError('root', { message: err.response?.data?.error || t('auth_invalidCredentials') });
    }
  };

  const quickLogin = async (account) => {
    try {
      await login(account.email, account.password);
      navigate(from, { replace: true });
    } catch (err) {
      setError('root', { message: err.response?.data?.error || t('auth_quickLoginFailed') });
    }
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 py-12 bg-gray-50 dark:bg-gray-950">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 mb-3">
            <Plane className="w-3.5 h-3.5" />
            Tunis-Carthage Duty Free
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">{t('auth_login')}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t('auth_loginSubtitle')}</p>
        </div>

        <div className="card p-6 sm:p-8">
          {errors.root && (
            <div className="flex gap-2 px-3 py-2.5 rounded-md mb-5 text-sm bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 text-red-700 dark:text-red-400">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <p>{errors.root.message}</p>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label={t('auth_email')}
              type="email"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
            />
            <PasswordInput
              label={t('auth_password')}
              autoComplete="current-password"
              error={errors.password?.message}
              {...register('password')}
            />

            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-xs text-primary-800 dark:text-primary-300 hover:underline">
                {t('auth_forgotPassword')}
              </Link>
            </div>

            <Button type="submit" variant="primary" className="w-full" loading={isSubmitting} size="md">
              {t('auth_login')}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-gray-600 dark:text-gray-400">
            {t('auth_newToBrand')}{' '}
            <Link to="/register" className="text-primary-800 dark:text-primary-300 hover:underline font-medium">
              {t('auth_createOne')}
            </Link>
          </p>
        </div>

        {/* Dev quick-login */}
        {import.meta.env.DEV && (
          <div className="mt-4 card p-3">
            <p className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold mb-2">
              Dev quick-login
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {DEV_ACCOUNTS.map((acc) => (
                <button
                  key={acc.label}
                  type="button"
                  onClick={() => quickLogin(acc)}
                  className="text-xs font-medium py-1.5 px-2 rounded border border-gray-300 dark:border-gray-700 hover:border-primary-800 hover:text-primary-800 dark:hover:border-primary-300 dark:hover:text-primary-300 transition-colors"
                >
                  {acc.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-gray-400 mt-2">
              <button
                type="button"
                className="hover:text-gray-600 dark:hover:text-gray-300"
                onClick={() => { setValue('email', DEV_ACCOUNTS[0].email); setValue('password', DEV_ACCOUNTS[0].password); }}
              >
                Fill form with Admin credentials
              </button>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
