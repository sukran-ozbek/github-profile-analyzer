import Image from "next/image";
import type { ReactNode } from "react";
import { formatCount, formatDate, formatJoined } from "@/lib/format";
import type { ActivityItem, Profile, RepoCard } from "@/lib/github/types";
import { Card } from "./Card";
import { ActivityIcon, BuildingIcon, CalendarIcon, ForkIcon, LinkIcon, PinIcon, StarIcon, UsersIcon } from "./Icons";
import { LanguageChart } from "./LanguageChart";
import { RelativeTime } from "./RelativeTime";

/** Links in the demo profile would point at made-up repositories, so it renders them as plain text. */
function MaybeLink({ href, live, className, children }: { href: string; live: boolean; className?: string; children: ReactNode }) {
  if (!live) return <span className={className}>{children}</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}

export function ProfileView({ profile }: { profile: Profile }) {
  const live = profile.meta.source === "github";

  return (
    <div className="space-y-6">
      <ProfileHeader profile={profile} live={live} />
      <Stats profile={profile} />

      <div className="grid gap-6 lg:grid-cols-5">
        <Card title="Languages" className="lg:col-span-2">
          <Languages profile={profile} />
        </Card>
        <Card title="Recent activity" icon={<ActivityIcon />} className="lg:col-span-3">
          <Activity items={profile.activity} live={live} />
        </Card>
      </div>

      <Card title="Most starred repositories" icon={<StarIcon />}>
        <TopRepos repos={profile.topRepos} live={live} />
      </Card>

      <p className="text-xs text-zinc-500">
        Based on {profile.meta.reposAnalyzed} public{" "}
        {profile.meta.reposAnalyzed === 1 ? "repository" : "repositories"}
        {profile.meta.reposTruncated ? " (the most recently pushed ones; GitHub lists 100 per page)" : ""}. Languages
        are counted by each repository&apos;s main language, and forks are left out.{" "}
        {live ? <>Data read from GitHub on {formatDate(profile.meta.fetchedAt, { dateStyle: "medium", timeStyle: "short" })} UTC and cached for up to an hour.</> : null}
      </p>
    </div>
  );
}

function ProfileHeader({ profile, live }: { profile: Profile; live: boolean }) {
  const details: { icon: ReactNode; content: ReactNode }[] = [];
  if (profile.company) details.push({ icon: <BuildingIcon />, content: profile.company });
  if (profile.location) details.push({ icon: <PinIcon />, content: profile.location });
  if (profile.website)
    details.push({
      icon: <LinkIcon />,
      content: (
        <MaybeLink href={profile.website} live={live} className="hover:underline">
          {profile.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
        </MaybeLink>
      ),
    });
  details.push({ icon: <CalendarIcon />, content: formatJoined(profile.joinedAt) });

  return (
    <section aria-label="Profile" className="flex flex-col gap-5 sm:flex-row sm:items-start">
      <Image
        src={profile.avatarUrl}
        alt=""
        width={96}
        height={96}
        priority
        unoptimized={profile.avatarUrl.startsWith("/")}
        className="h-24 w-24 rounded-full border border-zinc-200 dark:border-zinc-800"
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{profile.name ?? profile.login}</h1>
          {profile.isOrganization ? (
            <span className="rounded-full border border-zinc-300 px-2 py-0.5 text-xs text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
              Organization
            </span>
          ) : null}
        </div>
        <MaybeLink
          href={profile.url}
          live={live}
          className="text-zinc-500 hover:text-zinc-900 hover:underline dark:hover:text-zinc-100"
        >
          @{profile.login}
        </MaybeLink>
        {profile.bio ? <p className="mt-3 max-w-2xl text-zinc-700 dark:text-zinc-300">{profile.bio}</p> : null}

        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-zinc-600 dark:text-zinc-400">
          {details.map((detail, i) => (
            <li key={i} className="flex min-w-0 items-center gap-1.5">
              <span className="shrink-0">{detail.icon}</span>
              <span className="truncate">{detail.content}</span>
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <UsersIcon />
            <span>
              <strong className="font-semibold text-zinc-900 dark:text-zinc-100">{formatCount(profile.followers)}</strong>{" "}
              followers · <strong className="font-semibold text-zinc-900 dark:text-zinc-100">{formatCount(profile.following)}</strong>{" "}
              following
            </span>
          </li>
        </ul>
      </div>
    </section>
  );
}

function Stats({ profile }: { profile: Profile }) {
  const items = [
    { label: "Public repos", value: formatCount(profile.publicRepos) },
    { label: "Stars earned", value: formatCount(profile.stats.totalStars) },
    { label: "Times forked", value: formatCount(profile.stats.totalForks) },
    { label: "Top language", value: profile.stats.topLanguage ?? "None yet" },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-xl border border-zinc-200 bg-white px-4 py-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
        >
          <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">{item.label}</dt>
          <dd className="mt-1 truncate text-2xl font-semibold tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Languages({ profile }: { profile: Profile }) {
  if (profile.languages.length === 0) {
    return <Empty>No public repositories with a detected language yet.</Empty>;
  }
  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row lg:flex-col xl:flex-row">
      <LanguageChart languages={profile.languages} />
      <ul className="w-full space-y-2 text-sm">
        {profile.languages.map((slice) => (
          <li key={slice.name} className="flex items-center gap-2">
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: slice.color }} aria-hidden="true" />
            <span className="flex-1 truncate">{slice.name}</span>
            <span className="tabular-nums text-zinc-500">
              {slice.repos} {slice.repos === 1 ? "repo" : "repos"}
            </span>
            <span className="w-14 text-right font-medium tabular-nums">{slice.percent}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const KIND_DOT: Record<ActivityItem["kind"], string> = {
  push: "bg-emerald-500",
  pull_request: "bg-violet-500",
  review: "bg-violet-400",
  issue: "bg-amber-500",
  comment: "bg-sky-500",
  create: "bg-teal-500",
  delete: "bg-zinc-400",
  star: "bg-yellow-400",
  fork: "bg-zinc-500",
  release: "bg-pink-500",
  other: "bg-zinc-400",
};

function Activity({ items, live }: { items: ActivityItem[]; live: boolean }) {
  if (items.length === 0) {
    return <Empty>No public activity in the last 90 days.</Empty>;
  }
  return (
    <ol className="space-y-3">
      {items.map((item) => (
        <li key={item.id} className="flex gap-3 text-sm">
          <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${KIND_DOT[item.kind]}`} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="truncate">
              {item.summary} <span className="text-zinc-500">in</span>{" "}
              <MaybeLink href={item.repoUrl} live={live} className="font-medium hover:underline">
                {item.repo}
              </MaybeLink>
            </p>
          </div>
          <RelativeTime iso={item.createdAt} className="shrink-0 text-xs text-zinc-500" />
        </li>
      ))}
    </ol>
  );
}

function TopRepos({ repos, live }: { repos: RepoCard[]; live: boolean }) {
  if (repos.length === 0) {
    return <Empty>No public repositories yet.</Empty>;
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {repos.map((repo) => (
        <li
          key={repo.name}
          className="flex flex-col rounded-lg border border-zinc-200 p-4 transition-colors hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600"
        >
          <div className="flex items-start justify-between gap-2">
            <MaybeLink href={repo.url} live={live} className="truncate font-semibold text-sky-700 hover:underline dark:text-sky-400">
              {repo.name}
            </MaybeLink>
            {repo.archived ? (
              <span className="shrink-0 rounded-full border border-amber-300 px-2 text-xs text-amber-700 dark:border-amber-700 dark:text-amber-400">
                Archived
              </span>
            ) : null}
          </div>
          <p className="mt-1 line-clamp-2 flex-1 text-sm text-zinc-600 dark:text-zinc-400">
            {repo.description ?? <span className="italic text-zinc-400">No description</span>}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
            {repo.language ? (
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: repo.languageColor ?? undefined }} aria-hidden="true" />
                {repo.language}
              </span>
            ) : null}
            <span className="flex items-center gap-1" title={`${repo.stars} stars`}>
              <StarIcon width={14} height={14} />
              <span className="sr-only">Stars:</span>
              {formatCount(repo.stars)}
            </span>
            <span className="flex items-center gap-1" title={`${repo.forks} forks`}>
              <ForkIcon width={14} height={14} />
              <span className="sr-only">Forks:</span>
              {formatCount(repo.forks)}
            </span>
            {repo.pushedAt ? (
              <span>
                Updated <RelativeTime iso={repo.pushedAt} />
              </span>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-zinc-500">{children}</p>;
}
