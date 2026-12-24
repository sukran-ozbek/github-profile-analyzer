import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Notice } from "@/components/Notice";
import { ProfileSkeleton } from "@/components/ProfileSkeleton";
import { ProfileView } from "@/components/ProfileView";
import { RelativeTime } from "@/components/RelativeTime";
import { SearchForm } from "@/components/SearchForm";
import { getProfile } from "@/lib/github/data";
import { isValidUsername } from "@/lib/github/username";

export async function generateMetadata({ params }: PageProps<"/u/[username]">): Promise<Metadata> {
  const { username } = await params;
  return {
    title: username,
    description: `Languages, most starred repositories and recent activity of ${username} on GitHub.`,
  };
}

/**
 * The page itself never awaits `params`: the search bar and the skeleton form a
 * static shell that is served at once, and the profile streams in. After the
 * first visit Next.js keeps the finished page for that username (ISR).
 */
export default function ProfilePage({ params }: PageProps<"/u/[username]">) {
  return (
    <div className="space-y-8">
      <div className="max-w-md">
        <SearchForm />
      </div>
      <Suspense fallback={<ProfileSkeleton />}>
        <ProfileLoader params={params} />
      </Suspense>
    </div>
  );
}

async function ProfileLoader({ params }: Pick<PageProps<"/u/[username]">, "params">) {
  const { username } = await params;
  if (!isValidUsername(username)) notFound();

  const result = await getProfile(username);
  if (result.ok) return <ProfileView profile={result.profile} />;

  switch (result.reason) {
    case "invalid_username":
    case "not_found":
      notFound();
    case "rate_limited":
      return (
        <Notice title="GitHub needs a short break" tone="warning">
          <p>
            This site has used up its hourly allowance of GitHub API requests.
            {result.resetAt ? (
              <>
                {" "}
                It resets{" "}
                <RelativeTime iso={result.resetAt} fallback={{ timeStyle: "short" }} className="font-medium" />.
              </>
            ) : (
              " Please try again in a few minutes."
            )}
          </p>
          <p>Profiles you have already opened in the last hour still load.</p>
        </Notice>
      );
    case "upstream_error":
      return (
        <Notice title="GitHub didn't answer" tone="warning">
          <p>
            The GitHub API returned an error{result.status ? ` (${result.status})` : ""}. This is usually temporary,
            so try again in a minute.
          </p>
        </Notice>
      );
  }
}
