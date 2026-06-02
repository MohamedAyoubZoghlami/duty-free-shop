import { forwardRef } from 'react';
import { clsx } from 'clsx';
import { Loader2 } from '@/components/icons';

const variants = {
  primary:   'bg-primary-800 hover:bg-primary-900 text-white focus:ring-primary-800 border border-primary-800',
  secondary: 'bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-700 focus:ring-gray-400',
  danger:    'bg-red-600 hover:bg-red-700 text-white focus:ring-red-500 border border-red-600',
  ghost:     'bg-transparent hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 focus:ring-gray-400 border border-transparent',
  // `airport` kept as an alias for legacy callers — now identical to primary.
  airport:   'bg-primary-800 hover:bg-primary-900 text-white focus:ring-primary-800 border border-primary-800',
  success:   'bg-green-700 hover:bg-green-800 text-white focus:ring-green-600 border border-green-700',
  outline:   'bg-transparent border border-primary-800 text-primary-800 hover:bg-primary-50 dark:hover:bg-primary-900/20 focus:ring-primary-800',
};

const sizes = {
  xs: 'px-2 py-1 text-xs',
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-2.5 text-sm',
  xl: 'px-6 py-3 text-base',
};

export const Button = forwardRef(({
  children, variant = 'primary', size = 'md',
  className, loading, disabled, fullWidth, ...props
}, ref) => (
  <button
    ref={ref}
    className={clsx(
      'inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors',
      'focus:outline-none focus:ring-1 focus:ring-offset-1 dark:focus:ring-offset-gray-950',
      'disabled:opacity-50 disabled:cursor-not-allowed',
      variants[variant], sizes[size],
      fullWidth && 'w-full',
      className
    )}
    disabled={disabled || loading}
    {...props}
  >
    {loading && <Loader2 className="w-3.5 h-3.5 animate-spin flex-shrink-0" />}
    {children}
  </button>
));
Button.displayName = 'Button';
