/** Same layout as ProfileView, as grey blocks, so the page doesn't jump when data arrives. */
export function ProfileSkeleton() {
  const block = "rounded-xl bg-zinc-200/70 dark:bg-zinc-800/70";
  return (
    <div className="animate-pulse space-y-6" role="status" aria-label="Loading profile">
      <div className="flex flex-col gap-5 sm:flex-row">
        <div className="h-24 w-24 rounded-full bg-zinc-200/70 dark:bg-zinc-800/70" />
        <div className="flex-1 space-y-3">
          <div className={`h-8 w-56 ${block}`} />
          <div className={`h-4 w-32 ${block}`} />
          <div className={`h-4 w-full max-w-xl ${block}`} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={`h-20 ${block}`} />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <div className={`h-64 lg:col-span-2 ${block}`} />
        <div className={`h-64 lg:col-span-3 ${block}`} />
      </div>
      <div className={`h-72 ${block}`} />
      <span className="sr-only">Loading profile…</span>
    </div>
  );
}
