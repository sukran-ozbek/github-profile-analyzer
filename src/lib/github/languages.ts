/**
 * Colours for common languages, taken from GitHub Linguist so the chart looks
 * familiar. Anything not listed gets a stable colour from a neutral palette.
 */
const KNOWN: Record<string, string> = {
  "C#": "#178600",
  "C++": "#f34b7d",
  C: "#555555",
  CSS: "#663399",
  Dart: "#00B4AB",
  Dockerfile: "#384d54",
  Elixir: "#6e4a7e",
  Go: "#00ADD8",
  HTML: "#e34c26",
  Java: "#b07219",
  JavaScript: "#f1e05a",
  "Jupyter Notebook": "#DA5B0B",
  Kotlin: "#A97BFF",
  Lua: "#000080",
  PHP: "#4F5D95",
  PLpgSQL: "#336790",
  PowerShell: "#012456",
  Python: "#3572A5",
  Ruby: "#701516",
  Rust: "#dea584",
  SCSS: "#c6538c",
  Shell: "#89e051",
  Swift: "#F05138",
  TSQL: "#e38c00",
  TypeScript: "#3178c6",
  Vue: "#41b883",
  Svelte: "#ff3e00",
};

const FALLBACK = ["#8b5cf6", "#0ea5e9", "#14b8a6", "#f59e0b", "#ec4899", "#64748b"];

/** Colour used for the "Other" slice that groups the smaller languages. */
export const OTHER_COLOR = "#9ca3af";

export function languageColor(language: string): string {
  const known = KNOWN[language];
  if (known) return known;
  let hash = 0;
  for (const char of language) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return FALLBACK[hash % FALLBACK.length];
}
