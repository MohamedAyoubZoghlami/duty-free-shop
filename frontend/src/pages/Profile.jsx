import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { usersApi } from '@/services/api';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { Button } from '@/components/ui/Button';
import ImageDropzone from '@/components/ImageDropzone';

const profileSchema = z.object({
  name: z.string().min(2),
  phone_number: z.string().optional(),
  passport_number: z.string().optional(),
  nationality: z.string().optional(),
  date_of_birth: z.string().optional(),
  preferred_language: z.enum(['en', 'fr', 'ar']).optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'Minimum 8 characters'),
  confirmPassword: z.string(),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

function SectionCard({ title, description, children }) {
  return (
    <section className="card overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-800">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white">{title}</h2>
        {description && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{description}</p>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function ProfileForm({ user }) {
  const { loadUser } = useAuth();
  const { t } = useLanguage();

  const buildDefaults = (u) => ({
    name: u?.name || '',
    phone_number: u?.phone_number || '',
    passport_number: u?.passport_number || '',
    nationality: u?.nationality || '',
    date_of_birth: u?.date_of_birth ? u.date_of_birth.slice(0, 10) : '',
    preferred_language: u?.preferred_language || 'en',
  });

  const { register, handleSubmit, reset, formState: { errors, isSubmitting, isDirty } } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: buildDefaults(user),
  });

  useEffect(() => { reset(buildDefaults(user)); }, [user, reset]);

  const onSubmit = async (data) => {
    try {
      await usersApi.updateProfile(data);
      await loadUser();
      toast.success(t('profile_updateSuccess'));
    } catch (err) {
      toast.error(err.response?.data?.error || t('profile_updateFailed'));
    }
  };

  return (
    <SectionCard title={t('profile_personalInfo')} description={t('profile_personalInfoSub')}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input label={t('profile_email')} type="email" value={user?.email || ''} readOnly disabled helper={t('profile_emailLocked')} />
        <div className="grid sm:grid-cols-2 gap-4">
          <Input label={t('profile_fullName')} required error={errors.name?.message} {...register('name')} />
          <Input label={t('profile_phone')} type="tel" placeholder="+216 XX XXX XXX" error={errors.phone_number?.message} {...register('phone_number')} />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label={t('profile_passport')}
            placeholder={t('profile_passportPlaceholder')}
            error={errors.passport_number?.message}
            readOnly={!!user?.passport_number}
            disabled={!!user?.passport_number}
            helper={user?.passport_number ? t('profile_passportLocked') : t('profile_passportHelper')}
            {...register('passport_number')}
          />
          <Input label={t('profile_nationality')} placeholder="e.g. Tunisian" error={errors.nationality?.message} {...register('nationality')} />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Input
            label={t('profile_dob')}
            type="date"
            max={new Date(Date.now() - 18 * 365 * 24 * 3600 * 1000).toISOString().slice(0, 10)}
            error={errors.date_of_birth?.message}
            helper={t('profile_dobHelper')}
            {...register('date_of_birth')}
          />
          <div className="flex flex-col gap-1">
            <label className="text-[11px] uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400">{t('profile_language')}</label>
            <select className="input-base" {...register('preferred_language')}>
              <option value="en">English</option>
              <option value="fr">Français</option>
              <option value="ar">العربية</option>
            </select>
          </div>
        </div>
        <div className="pt-1">
          <Button type="submit" variant="primary" loading={isSubmitting} disabled={!isDirty}>
            {t('profile_save')}
          </Button>
        </div>
      </form>
    </SectionCard>
  );
}

function AvatarForm({ user }) {
  const { loadUser } = useAuth();
  const { t } = useLanguage();

  const handleChange = async (url) => {
    try {
      if (url === null && user?.avatar_url) {
        await usersApi.deleteAvatar();
        toast.success(t('profile_avatarRemoved'));
      }
      await loadUser();
    } catch (err) {
      toast.error(err.response?.data?.error || t('profile_updateFailed'));
    }
  };

  return (
    <SectionCard title={t('profile_avatar')} description={t('profile_avatarSub')}>
      <ImageDropzone
        value={user?.avatar_url || ''}
        onChange={handleChange}
        upload={usersApi.uploadAvatar}
        fieldName="avatar"
        maxSizeMB={8}
        shape="circle"
        hint={t('profile_avatarHint')}
      />
    </SectionCard>
  );
}

function PasswordForm() {
  const { t } = useLanguage();
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(passwordSchema),
  });

  const onSubmit = async (data) => {
    try {
      await usersApi.changePassword({ currentPassword: data.currentPassword, newPassword: data.newPassword });
      toast.success(t('profile_passwordSuccess'));
      reset();
    } catch (err) {
      toast.error(err.response?.data?.error || t('profile_passwordFailed'));
    }
  };

  return (
    <SectionCard title={t('profile_changePassword')} description={t('profile_changePasswordSub')}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <PasswordInput label={t('profile_currentPassword')}    autoComplete="current-password" error={errors.currentPassword?.message} {...register('currentPassword')} />
        <PasswordInput label={t('profile_newPassword')}        autoComplete="new-password" helper={t('auth_minChars')} error={errors.newPassword?.message} {...register('newPassword')} />
        <PasswordInput label={t('profile_confirmNewPassword')} autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        <Button type="submit" variant="secondary" loading={isSubmitting}>{t('profile_updatePassword')}</Button>
      </form>
    </SectionCard>
  );
}

export default function Profile() {
  const { user } = useAuth();
  const { t } = useLanguage();

  return (
    <div className="page-container py-8 max-w-3xl">
      <div className="mb-6 pb-5 border-b border-gray-200 dark:border-gray-800">
        <h1 className="page-title">{t('profile_title')}</h1>
        <p className="page-subtitle">{t('profile_subtitle')}</p>
      </div>

      {/* Identity row */}
      <div className="card p-4 mb-6 flex items-center gap-4">
        <div className="w-12 h-12 rounded-full overflow-hidden bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200 flex items-center justify-center text-sm font-semibold shrink-0">
          {user?.avatar_url ? (
            <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
          ) : (
            user?.name?.slice(0, 2).toUpperCase() || '?'
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{user?.name}</p>
          <p className="text-xs text-gray-500 truncate">{user?.email}</p>
        </div>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
          {t(`role_${user?.role || 'traveler'}`)}
        </span>
      </div>

      <div className="space-y-5">
        <AvatarForm user={user} />
        <ProfileForm user={user} />
        <PasswordForm />
      </div>
    </div>
  );
}
