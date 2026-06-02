import { Toaster, ToastBar, toast } from 'react-hot-toast';

/**
 * Globally-mounted toast container.
 *
 * - 3000ms default duration (success / blank / loading)
 * - 4000ms for errors (more time to read failure details)
 * - Every toast renders an explicit × close button so users can dismiss early
 *
 * Loading toasts ignore the close button (they're driven by a promise lifecycle).
 */
export default function AppToaster() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 3000,
        style: { fontSize: '14px' },
        success: {
          duration: 3000,
          iconTheme: { primary: '#10b981', secondary: '#fff' },
        },
        error: {
          duration: 4000,
          iconTheme: { primary: '#ef4444', secondary: '#fff' },
        },
        loading: {
          duration: Infinity,
        },
      }}
    >
      {(t) => (
        <ToastBar toast={t}>
          {({ icon, message }) => (
            <div className="flex items-center gap-2 pr-1">
              {icon}
              <div className="flex-1">{message}</div>
              {t.type !== 'loading' && (
                <button
                  type="button"
                  onClick={() => toast.dismiss(t.id)}
                  aria-label="Dismiss notification"
                  className="ml-1 -mr-1 w-6 h-6 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 dark:hover:text-gray-200 transition-colors text-lg leading-none focus:outline-none focus:ring-2 focus:ring-airport-navy"
                >
                  ×
                </button>
              )}
            </div>
          )}
        </ToastBar>
      )}
    </Toaster>
  );
}
