import Link from "next/link";
import type { ReactNode } from "react";

/** A centred message with a way out: search again or open the demo profile. */
export function Notice({ title, children, tone = "neutral" }: { title: string; children: ReactNode; tone?: "neutral" | "warning" }) {
  const border =
    tone === "warning"
      ? "border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40"
      : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900";
  return (
    <div className={`mx-auto max-w-xl rounded-xl border p-6 text-center shadow-sm ${border}`}>
      <h1 className="text-xl font-semibold">{title}</h1>
      <div className="mt-2 space-y-3 text-zinc-600 dark:text-zinc-400">{children}</div>
      <div className="mt-5 flex justify-center gap-3 text-sm">
        <Link href="/" className="rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900">
          Search again
        </Link>
        <Link href="/demo" className="rounded-lg border border-zinc-300 px-4 py-2 font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
          See the demo profile
        </Link>
      </div>
    </div>
  );
}
