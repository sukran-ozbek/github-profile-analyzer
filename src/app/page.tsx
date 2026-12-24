import Link from "next/link";
import { SearchForm } from "@/components/SearchForm";

const EXAMPLES = ["torvalds", "gaearon", "sindresorhus"];

export default function Home() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center py-8 text-center sm:py-16">
      <h1 className="text-balance text-3xl font-bold tracking-tight sm:text-5xl">
        A GitHub profile at a glance
      </h1>
      <p className="mt-4 text-balance text-lg text-zinc-600 dark:text-zinc-400">
        Enter a username to see which languages they use, their most starred repositories and what they have been
        working on lately.
      </p>

      <div className="mt-8 w-full max-w-lg">
        <SearchForm autoFocus />
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-sm">
        <span className="text-zinc-500">Try</span>
        {EXAMPLES.map((name) => (
          <Link
            key={name}
            href={`/u/${name}`}
            className="rounded-full border border-zinc-300 px-3 py-1 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            {name}
          </Link>
        ))}
        <span className="text-zinc-500">or the</span>
        <Link
          href="/demo"
          className="rounded-full border border-sky-300 px-3 py-1 text-sky-700 hover:bg-sky-50 dark:border-sky-800 dark:text-sky-400 dark:hover:bg-sky-950"
        >
          demo profile
        </Link>
      </div>

      <p className="mt-12 max-w-md text-xs text-zinc-500">
        Only public data is shown. Results are cached for an hour, so a profile you just changed may take a while to
        update.
      </p>
    </div>
  );
}
