import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import { contactApi } from '@/services/api';
import { Input, Textarea } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import LoginPromptModal from '@/components/LoginPromptModal';
import { MapPin, Phone, Plane, CheckCircle2, AlertCircle, ExternalLink, LogIn } from '@/components/icons';

// Same constraints the backend enforces (express-validator)
const buildSchema = (t) => z.object({
  name: z.string()
    .trim()
    .min(2,   t('contact_error_name'))
    .max(100, t('contact_error_name')),
  email: z.string()
    .trim()
    .min(1,  t('contact_error_email'))
    .email(  t('contact_error_email')),
  subject: z.string()
    .trim()
    .min(3,   t('contact_error_subject'))
    .max(200, t('contact_error_subject')),
  message: z.string()
    .trim()
    .min(10,   t('contact_error_message'))
    .max(5000, t('contact_error_message')),
});

export default function Contact() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [sent, setSent] = useState(false);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);

  const {
    register, handleSubmit, reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm({
    resolver: zodResolver(buildSchema(t)),
    mode: 'onTouched',
    // Auto-fill from the logged-in user so they don't retype their details.
    defaultValues: {
      name:  user?.name  || '',
      email: user?.email || '',
      subject: '',
      message: '',
    },
  });

  // If the auth state resolves after the form mounts, hydrate the defaults.
  useEffect(() => {
    if (user) {
      reset({
        name:    user.name  || '',
        email:   user.email || '',
        subject: '',
        message: '',
      });
    }
  }, [user, reset]);

  const onSubmit = async (data) => {
    try {
      await contactApi.send(data);
      reset();
      setSent(true);
    } catch (err) {
      const apiError = err.response?.data?.error || err.response?.data?.message;
      const firstFieldErr = err.response?.data?.errors?.[0]?.msg;
      setError('root', { message: apiError || firstFieldErr || t('contact_send_failed') });
    }
  };

  return (
    <div>
      {/* Hero */}
      <section className="bg-primary-800 text-white border-b border-primary-900">
        <div className="page-container py-12 sm:py-16 max-w-3xl">
          <h1 className="text-3xl font-semibold tracking-tight">{t('contact_title')}</h1>
          <p className="text-sm text-white/70 mt-2">{t('contact_subtitle')}</p>
        </div>
      </section>

      <section className="page-container py-10 max-w-5xl">
        <div className="grid lg:grid-cols-5 gap-6">
          {/* Form */}
          <div className="lg:col-span-3 card p-6 sm:p-8">
            <h2 className="section-title mb-5">{t('contact_sendMessage')}</h2>

            {!user ? (
              <div className="text-center py-10">
                <LogIn className="w-10 h-10 text-gray-300 dark:text-gray-700 mx-auto mb-3" strokeWidth={1.25} />
                <p className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                  {t('contact_guestTitle')}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-5 max-w-sm mx-auto">
                  {t('contact_guestSubtitle')}
                </p>
                <Button variant="primary" size="md" onClick={() => setLoginPromptOpen(true)}>
                  {t('common_signIn')}
                </Button>
              </div>
            ) : sent ? (
              <div className="text-center py-8">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-3" strokeWidth={1.5} />
                <p className="text-sm font-medium text-gray-900 dark:text-white">{t('contact_messageSent')}</p>
                <p className="text-xs text-gray-500 mt-1">{t('contact_messageSentSub')}</p>
                <Button variant="secondary" size="sm" className="mt-5" onClick={() => setSent(false)}>
                  {t('contact_sendAnother')}
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                {errors.root && (
                  <div className="flex gap-2 px-3 py-2.5 rounded-md text-sm bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 text-red-700 dark:text-red-400">
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    <p>{errors.root.message}</p>
                  </div>
                )}

                <Input
                  label={t('profile_fullName')}
                  required
                  error={errors.name?.message}
                  autoComplete="name"
                  readOnly={!!user}
                  helper={user ? t('contact_fromAccount') : undefined}
                  {...register('name')}
                />
                <Input
                  label={t('profile_email')}
                  type="email"
                  required
                  error={errors.email?.message}
                  autoComplete="email"
                  readOnly={!!user}
                  helper={user ? t('contact_replyEmail') : undefined}
                  {...register('email')}
                />
                <Input
                  label={t('contact_subject')}
                  required
                  error={errors.subject?.message}
                  {...register('subject')}
                />
                <Textarea
                  label={t('contact_message')}
                  rows={5}
                  required
                  error={errors.message?.message}
                  helper={t('contact_message_helper')}
                  {...register('message')}
                />

                <Button type="submit" variant="primary" loading={isSubmitting} className="w-full">
                  {t('contact_send')}
                </Button>
                <p className="text-[11px] text-gray-400 text-center">
                  {t('contact_emailDirectly')}
                </p>
              </form>
            )}
          </div>

          {/* Info column */}
          <div className="lg:col-span-2 space-y-4">
            <div className="card p-5">
              <div className="flex items-center gap-2.5 mb-2">
                <MapPin className="w-4 h-4 text-primary-800 dark:text-primary-300" strokeWidth={1.75} />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{t('contact_location')}</h3>
              </div>
              <p className="text-sm text-gray-900 dark:text-gray-100 font-medium">{t('contact_address1')}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{t('contact_address2')}</p>
              <p className="text-xs text-primary-800 dark:text-primary-300 mt-1">{t('contact_counters')}</p>
              <div className="mt-4 rounded-md overflow-hidden border border-gray-200 dark:border-gray-800">
                <iframe
                  title="Tunis-Carthage International Airport"
                  src="https://www.openstreetmap.org/export/embed.html?bbox=10.1900%2C36.8300%2C10.2600%2C36.8750&layer=mapnik&marker=36.8510%2C10.2272"
                  width="100%"
                  height="200"
                  style={{ border: 0, display: 'block' }}
                  loading="lazy"
                  allowFullScreen
                />
                <div className="flex items-center justify-end px-3 py-2 bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800">
                  <a
                    href="https://www.openstreetmap.org/?mlat=36.8510&mlon=10.2272#map=14/36.8510/10.2272"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-primary-800 dark:text-primary-300 font-medium hover:underline"
                  >
                    {t('contact_openInMaps')} <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>

            <div className="card p-5">
              <div className="flex items-center gap-2.5 mb-2">
                <Phone className="w-4 h-4 text-primary-800 dark:text-primary-300" strokeWidth={1.75} />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{t('contact_phoneHours')}</h3>
              </div>
              <p className="text-sm text-gray-700 dark:text-gray-300 font-mono">+216 71 754 000</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{t('contact_hours')}</p>
            </div>

            <div className="card p-5">
              <div className="flex items-center gap-2.5 mb-2">
                <Plane className="w-4 h-4 text-primary-800 dark:text-primary-300" strokeWidth={1.75} />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{t('contact_reservationSupport')}</h3>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                {t('contact_reservationSupportBody')}
              </p>
            </div>
          </div>
        </div>
      </section>

      <LoginPromptModal
        isOpen={loginPromptOpen}
        onClose={() => setLoginPromptOpen(false)}
        action={t('contact_signinAction')}
      />
    </div>
  );
}
