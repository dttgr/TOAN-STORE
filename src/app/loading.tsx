export default function GlobalLoading() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
      <div className="relative w-10 h-10">
        <div className="absolute inset-0 rounded-full border-2 border-zinc-200 dark:border-zinc-800" />
        <div className="absolute inset-0 rounded-full border-2 border-zinc-900 dark:border-white border-t-transparent animate-spin" />
      </div>
      <p className="text-xs tracking-widest uppercase text-zinc-400 font-semibold">TOAN STORE</p>
    </div>
  );
}
