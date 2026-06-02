import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { Button } from '@/components/ui/Button';
import { AlertCircle, Mail, RefreshCw } from '@/components/icons';

const CODE_LENGTH = 6;
const RESEND_COOLDOWN = 30; // seconds

export default function VerifyCode() {
  const { t } = useLanguage();
  const { verifyCode, resendVerification } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email || '';

  const [digits, setDigits] = useState(Array(CODE_LENGTH).fill(''));
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const inputsRef = useRef([]);

  // If the user lands here without an email in state (refresh, direct nav), bounce to register.
  useEffect(() => {
    if (!email) navigate('/register', { replace: true });
    else inputsRef.current[0]?.focus();
  }, [email, navigate]);

  // Resend cooldown tick
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const handleChange = (i, val) => {
    const v = val.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[i] = v;
    setDigits(next);
    setErrorMsg('');
    if (v && i < CODE_LENGTH - 1) inputsRef.current[i + 1]?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      inputsRef.current[i - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && i > 0) inputsRef.current[i - 1]?.focus();
    if (e.key === 'ArrowRight' && i < CODE_LENGTH - 1) inputsRef.current[i + 1]?.focus();
  };

  const handlePaste = (e) => {
    const text = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, CODE_LENGTH);
    if (!text) return;
    e.preventDefault();
    const next = Array(CODE_LENGTH).fill('');
    for (let i = 0; i < text.length; i++) next[i] = text[i];
    setDigits(next);
    const lastFilled = Math.min(text.length, CODE_LENGTH) - 1;
    inputsRef.current[lastFilled]?.focus();
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const code = digits.join('');
    if (code.length !== CODE_LENGTH) {
      setErrorMsg(t('verify_codeRequired'));
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      await verifyCode({ email, code });
      toast.success(t('verify_success'));
      navigate('/', { replace: true });
    } catch (err) {
      setErrorMsg(err.response?.data?.error || t('verify_invalid'));
      setDigits(Array(CODE_LENGTH).fill(''));
      inputsRef.current[0]?.focus();
    } finally {
      setSubmitting(false);
    }
  };

  // Auto-submit when all 6 digits are typed
  useEffect(() => {
    if (digits.every((d) => d !== '') && !submitting) {
      handleSubmit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [digits.join('')]);

  const handleResend = async () => {
    if (cooldown > 0) return;
    try {
      await resendVerification(email);
      toast.success(t('verify_resentToast'));
      setCooldown(RESEND_COOLDOWN);
    } catch {
      toast.error(t('verify_resendFailed'));
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-12 bg-gray-50 dark:bg-gray-950">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex w-12 h-12 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-800 dark:text-primary-200 items-center justify-center mb-3">
            <Mail className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white">{t('verify_title')}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 max-w-sm mx-auto">
            {t('verify_subtitle')} <strong className="text-gray-900 dark:text-white">{email}</strong>.
          </p>
        </div>

        <div className="card p-6 sm:p-8">
          {errorMsg && (
            <div className="flex gap-2 px-3 py-2.5 rounded-md mb-5 text-sm bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 text-red-700 dark:text-red-400">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <p>{errorMsg}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-[11px] uppercase tracking-wider font-semibold text-gray-500 mb-2 text-center">
                {t('verify_codeLabel')}
              </label>
              <div className="flex gap-2 justify-center" onPaste={handlePaste}>
                {digits.map((d, i) => (
                  <input
                    key={i}
                    ref={(el) => (inputsRef.current[i] = el)}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    value={d}
                    onChange={(e) => handleChange(i, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(i, e)}
                    autoComplete="one-time-code"
                    className="w-11 h-12 sm:w-12 sm:h-14 text-center text-xl font-semibold font-mono tabular-nums rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-primary-800 focus:border-primary-800 transition-colors"
                  />
                ))}
              </div>
            </div>

            <Button type="submit" variant="primary" className="w-full" loading={submitting}>
              {t('verify_confirm')}
            </Button>
          </form>

          <div className="mt-5 text-center">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">{t('verify_didntReceive')}</p>
            <button
              type="button"
              onClick={handleResend}
              disabled={cooldown > 0}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-800 dark:text-primary-300 hover:underline disabled:opacity-50 disabled:cursor-not-allowed disabled:no-underline"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {cooldown > 0 ? `${t('verify_resendIn')} ${cooldown}s` : t('verify_resend')}
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-gray-600 dark:text-gray-400">
          <Link to="/register" className="text-primary-800 dark:text-primary-300 hover:underline">
            ← {t('verify_changeEmail')}
          </Link>
        </p>
      </div>
    </div>
  );
}
