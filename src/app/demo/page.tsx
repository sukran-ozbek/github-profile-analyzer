import type { Metadata } from "next";
import { ProfileView } from "@/components/ProfileView";
import { getDemoProfile } from "@/lib/github/demo";

export const metadata: Metadata = {
  title: "Demo profile",
  description: "A made-up profile that shows every part of the analyzer without calling GitHub.",
};

/** Fully static: built at deploy time from sample data, no GitHub request and no token needed. */
export default function DemoPage() {
  return (
    <div className="space-y-6">
      <p className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200">
        This is a demo with made-up data, so you can see every part of the page without calling GitHub.
      </p>
      <ProfileView profile={getDemoProfile()} />
    </div>
  );
}
