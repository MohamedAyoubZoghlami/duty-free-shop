import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { Button } from '@/components/ui/Button';
import { AlertCircle, Plane } from '@/components/icons';

const buildSchema = (t) => z.object({
  name: z.string().min(2, t('auth_nameTooShort')),
  email: z.string().email(t('auth_invalidEmail')),
  password: z.string().min(8, t('auth_minChars')),
  confirmPassword: z.string(),
  acceptTerms: z.boolean().refine((v) => v === true, { message: t('auth_acceptTermsRequired') }),
}).refine((d) => d.password === d.confirmPassword, {
  message: t('auth_passwordMismatch'),
  path: ['confirmPassword'],
});

export default function Register() {
  const { register: authRegister } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } = useForm({
    resolver: zodResolver(buildSchema(t)),
    defaultValues: { acceptTerms: false },
  });

  const onSubmit = async (data) => {
    try {
      await authRegister({ name: data.name, email: data.email, password: data.password });
      // Backend just queued the verification email — send the user to the code screen.
      navigate('/verify-code', { state: { email: data.email } });
    } catch (err) {
      const msg = err.response?.data?.error
        || err.response?.data?.details?.[0]?.message
        || (err.code === 'ERR_NETWORK' ? 'Backend not reachable.' : t('auth_registrationFailed'));
      setError('root', { message: msg });
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-12 bg-gray-50 dark:bg-gray-950">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 mb-3">
            <Plane className="w-3.5 h-3.5" />
            Tunis-Carthage Duty Free
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">{t('auth_register')}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t('auth_registerSubtitle')}</p>
        </div>

        <div className="card p-6 sm:p-8">
          {errors.root && (
            <div className="flex gap-2 px-3 py-2.5 rounded-md mb-5 text-sm bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 text-red-700 dark:text-red-400">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <p>{errors.root.message}</p>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input label={t('profile_fullName')} autoComplete="name" error={errors.name?.message} required {...register('name')} />
            <Input label={t('auth_email')} type="email" autoComplete="email" error={errors.email?.message} required {...register('email')} />
            <PasswordInput
              label={t('auth_password')}
              autoComplete="new-password"
              helper={t('auth_minChars')}
              error={errors.password?.message}
              required
              {...register('password')}
            />
            <PasswordInput
              label={t('auth_confirmPassword')}
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
              required
              {...register('confirmPassword')}
            />

            <div>
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-0.5 w-4 h-4 rounded border-gray-300 dark:border-gray-700 text-primary-800 focus:ring-primary-800 focus:ring-offset-0"
                  {...register('acceptTerms')}
                />
                <span className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                  {t('auth_acceptTermsPrefix')}{' '}
                  <Link to="/terms"   target="_blank" className="text-primary-800 dark:text-primary-300 hover:underline">{t('footer_terms')}</Link>{' '}
                  {t('auth_and')}{' '}
                  <Link to="/privacy" target="_blank" className="text-primary-800 dark:text-primary-300 hover:underline">{t('footer_privacy')}</Link>.
                </span>
              </label>
              {errors.acceptTerms && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.acceptTerms.message}</p>}
            </div>

            <Button type="submit" variant="primary" className="w-full" loading={isSubmitting} size="md">
              {t('auth_register')}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-gray-600 dark:text-gray-400">
            {t('auth_hasAccount')}{' '}
            <Link to="/login" className="text-primary-800 dark:text-primary-300 hover:underline font-medium">
              {t('auth_login')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
