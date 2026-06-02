import { forwardRef } from 'react';
import { clsx } from 'clsx';

const labelCls  = 'text-[11px] uppercase tracking-wider font-semibold text-gray-500 dark:text-gray-400';
const helperCls = 'text-xs text-gray-500 dark:text-gray-400';
const errorCls  = 'text-xs text-red-600 dark:text-red-400';

export const Input = forwardRef(({ label, error, helper, className, required, ...props }, ref) => (
  <div className="flex flex-col gap-1">
    {label && (
      <label className={labelCls}>
        {label}{required && <span className="text-red-500 ml-1">*</span>}
      </label>
    )}
    <input
      ref={ref}
      className={clsx('input-base', error && 'input-error', className)}
      {...props}
    />
    {error  && <p className={errorCls}>{error}</p>}
    {helper && !error && <p className={helperCls}>{helper}</p>}
  </div>
));
Input.displayName = 'Input';

export const Select = forwardRef(({ label, error, helper, children, className, required, ...props }, ref) => (
  <div className="flex flex-col gap-1">
    {label && (
      <label className={labelCls}>
        {label}{required && <span className="text-red-500 ml-1">*</span>}
      </label>
    )}
    <select
      ref={ref}
      className={clsx('input-base cursor-pointer', error && 'input-error', className)}
      {...props}
    >
      {children}
    </select>
    {error  && <p className={errorCls}>{error}</p>}
    {helper && !error && <p className={helperCls}>{helper}</p>}
  </div>
));
Select.displayName = 'Select';

export const Textarea = forwardRef(({ label, error, helper, className, required, rows = 3, ...props }, ref) => (
  <div className="flex flex-col gap-1">
    {label && (
      <label className={labelCls}>
        {label}{required && <span className="text-red-500 ml-1">*</span>}
      </label>
    )}
    <textarea
      ref={ref}
      rows={rows}
      className={clsx('input-base resize-none', error && 'input-error', className)}
      {...props}
    />
    {error  && <p className={errorCls}>{error}</p>}
    {helper && !error && <p className={helperCls}>{helper}</p>}
  </div>
));
Textarea.displayName = 'Textarea';
