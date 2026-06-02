import { clsx } from 'clsx';

const STATUS_CLASS = {
  pending:   'badge-pending',
  confirmed: 'badge-confirmed',
  packed:    'badge-packed',
  ready:     'badge-ready',
  collected: 'badge-collected',
  cancelled: 'badge-cancelled',
  expired:   'badge-expired',
};

export const StatusBadge = ({ status, label }) => (
  <span className={STATUS_CLASS[status] || 'badge bg-gray-100 text-gray-700'}>
    {label || status}
  </span>
);

export const Badge = ({ children, className, ...props }) => (
  <span className={clsx('badge', className)} {...props}>{children}</span>
);
