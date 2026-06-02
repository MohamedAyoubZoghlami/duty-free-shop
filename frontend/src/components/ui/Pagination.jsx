import { Button } from './Button';

export const Pagination = ({ page, totalPages, onPageChange, className = '' }) => {
  if (totalPages <= 1) return null;
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`}>
      <Button
        variant="secondary" size="sm"
        onClick={() => onPageChange(page - 1)}
        disabled={page === 1}
        aria-label="Previous page"
      >
        ← Prev
      </Button>
      <span className="text-sm text-gray-600 dark:text-gray-400 select-none">
        Page {page} / {totalPages}
      </span>
      <Button
        variant="secondary" size="sm"
        onClick={() => onPageChange(page + 1)}
        disabled={page === totalPages}
        aria-label="Next page"
      >
        Next →
      </Button>
    </div>
  );
};
