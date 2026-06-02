import { useNavigate, useLocation } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

export default function LoginPromptModal({ isOpen, onClose, action }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const goLogin = () => {
    onClose?.();
    navigate('/login', { state: { from: location.pathname + location.search } });
  };

  const goRegister = () => {
    onClose?.();
    navigate('/register', { state: { from: location.pathname + location.search } });
  };

  const message = (action || t('common_addToCartAction'));

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('common_signinRequired')} size="sm">
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-5">
        {t('common_signinAction').replace('{action}', message)}
      </p>
      <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
        <Button variant="secondary" onClick={onClose}>{t('common_notNow')}</Button>
        <Button variant="secondary" onClick={goRegister}>{t('common_createAccount')}</Button>
        <Button variant="airport" onClick={goLogin}>{t('common_signIn')}</Button>
      </div>
    </Modal>
  );
}
