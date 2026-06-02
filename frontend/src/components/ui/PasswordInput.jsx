import { forwardRef, useState } from 'react';
import { clsx } from 'clsx';
import { Eye, EyeOff } from '@/components/icons';

const labelCls  = 'text-[11px] uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400';
const helperCls = 'text-xs text-gray-500 dark:text-gray-400';
const errorCls  = 'text-xs text-red-600 dark:text-red-400';

/**
 * Password field with a built-in show/hide eye toggle.
 * Same API as <Input>, only the type is always password and an extra button
 * sits on the right edge to flip visibility.
 */
export const PasswordInput = forwardRef(({ label, error, helper, className, required, ...props }, ref) => {
  const [visible, setVisible] = useState(false);
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className={labelCls}>
          {label}{required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          type={visible ? 'text' : 'password'}
          className={clsx('input-base pr-10', error && 'input-error', className)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
          aria-label={visible ? 'Hide password' : 'Show password'}
          tabIndex={-1}
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      {error  && <p className={errorCls}>{error}</p>}
      {helper && !error && <p className={helperCls}>{helper}</p>}
    </div>
  );
});
PasswordInput.displayName = 'PasswordInput';
