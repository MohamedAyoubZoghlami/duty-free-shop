import { clsx } from 'clsx';

export const Skeleton = ({ className }) => (
  <div className={clsx('skeleton', className)} />
);

export const ProductCardSkeleton = () => (
  <div className="card overflow-hidden">
    <Skeleton className="h-52 w-full rounded-none" />
    <div className="p-4 space-y-3">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-2/3" />
      <div className="flex justify-between items-center pt-2">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-9 w-28 rounded-lg" />
      </div>
    </div>
  </div>
);

export const TableRowSkeleton = ({ cols = 5 }) => (
  <tr>
    {Array.from({ length: cols }).map((_, i) => (
      <td key={i} className="px-4 py-3"><Skeleton className="h-4 w-full" /></td>
    ))}
  </tr>
);

export const ReservationCardSkeleton = () => (
  <div className="card p-5 space-y-3">
    <div className="flex justify-between">
      <Skeleton className="h-5 w-28" />
      <Skeleton className="h-6 w-20 rounded-full" />
    </div>
    <Skeleton className="h-4 w-48" />
    <Skeleton className="h-4 w-36" />
  </div>
);
