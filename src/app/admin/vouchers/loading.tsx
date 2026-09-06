import TableSkeleton from '@/components/admin/TableSkeleton';

export default function AdminListLoading() {
  return (
    <div className="space-y-6 animate-pulse p-4 sm:p-6">
      <div className="h-8 bg-zinc-200 dark:bg-zinc-800 rounded-xl w-48" />
      <div className="flex gap-3 flex-wrap">
        <div className="h-10 bg-zinc-100 dark:bg-zinc-800/60 rounded-xl w-64" />
        <div className="h-10 bg-zinc-100 dark:bg-zinc-800/60 rounded-xl w-36" />
      </div>
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-100 dark:border-zinc-800 overflow-hidden shadow-xs">
        <div className="p-5 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center">
          <div className="h-5 bg-zinc-200 dark:bg-zinc-800 rounded w-40" />
          <div className="h-5 bg-zinc-200 dark:bg-zinc-800 rounded w-20" />
        </div>
        <TableSkeleton columns={7} rows={8} />
      </div>
    </div>
  );
}
