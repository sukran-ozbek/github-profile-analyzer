"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { isValidUsername, normalizeUsername } from "@/lib/github/username";

export function SearchForm({ defaultValue = "", autoFocus = false }: { defaultValue?: string; autoFocus?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(defaultValue);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputId = useId();
  const errorId = useId();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const username = normalizeUsername(value);
    if (!username) {
      setError("Enter a GitHub username.");
      return;
    }
    if (!isValidUsername(username)) {
      setError("That isn't a valid GitHub username: use letters, numbers and single hyphens, up to 39 characters.");
      return;
    }
    setError(null);
    startTransition(() => router.push(`/u/${username}`));
  }

  return (
    <form onSubmit={onSubmit} role="search" className="w-full" noValidate>
      <label htmlFor={inputId} className="sr-only">
        GitHub username
      </label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-zinc-400">@</span>
          <input
            id={inputId}
            name="username"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="octocat or a profile URL"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus={autoFocus}
            maxLength={100}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className="w-full rounded-lg border border-zinc-300 bg-white py-2.5 pl-8 pr-3 text-base shadow-sm placeholder:text-zinc-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30 aria-[invalid=true]:border-red-500 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {pending ? "Loading…" : "Analyze"}
        </button>
      </div>
      <p id={errorId} role="alert" className="mt-2 min-h-5 text-sm text-red-600 dark:text-red-400">
        {error}
      </p>
    </form>
  );
}
