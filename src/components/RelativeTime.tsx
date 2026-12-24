"use client";

import { useSyncExternalStore } from "react";
import { formatDate, formatRelative } from "@/lib/format";

// One shared clock for every timestamp on the page, ticking once a minute.
let now = Date.now();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!timer) {
    now = Date.now();
    timer = setInterval(() => {
      now = Date.now();
      listeners.forEach((l) => l());
    }, 60_000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

/**
 * The server (and the prerendered shell) shows a fixed date; the browser
 * swaps in "3 days ago". This avoids hydration mismatches and keeps the
 * relative time correct for cached pages.
 */
export function RelativeTime({
  iso,
  className,
  fallback = { dateStyle: "medium" },
}: {
  iso: string;
  className?: string;
  /** How to print the time before the browser takes over. */
  fallback?: Intl.DateTimeFormatOptions;
}) {
  const current = useSyncExternalStore(
    subscribe,
    () => now,
    () => null,
  );
  const absolute = formatDate(iso, { dateStyle: "medium", timeStyle: "short" });

  return (
    <time dateTime={iso} title={`${absolute} UTC`} className={className}>
      {current === null ? formatDate(iso, fallback) : formatRelative(iso, new Date(current))}
    </time>
  );
}
