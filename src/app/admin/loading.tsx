import TableSkeleton from '@/components/admin/TableSkeleton';

export default function AdminLoading() {
  return (
    <div className="space-y-6 animate-pulse p-4 sm:p-6">
      {/* Header Skeleton */}
      <div className="h-10 bg-zinc-200 dark:bg-zinc-800 rounded-2xl w-64 max-w-full" />

      {/* Metric Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-32 bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-100 dark:border-zinc-800 p-6 space-y-3"
          >
            <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-24" />
            <div className="h-8 bg-zinc-200 dark:bg-zinc-800 rounded w-32" />
          </div>
        ))}
      </div>

      {/* Table Skeleton */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-100 dark:border-zinc-800 overflow-hidden shadow-xs">
        <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center">
          <div className="h-6 bg-zinc-200 dark:bg-zinc-800 rounded w-48" />
          <div className="h-10 bg-zinc-200 dark:bg-zinc-800 rounded-xl w-64 hidden sm:block" />
        </div>
        <TableSkeleton columns={6} rows={6} />
      </div>
    </div>
  );
}
