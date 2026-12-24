"use client";

import { Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { LanguageSlice } from "@/lib/github/types";

/**
 * Donut chart of the language breakdown. The legend next to it carries the same
 * numbers as text, so the chart itself is decorative for screen readers.
 */
export function LanguageChart({ languages }: { languages: LanguageSlice[] }) {
  // Recharts reads each sector's colour from the `fill` field of its data entry.
  const data = languages.map((slice) => ({ ...slice, fill: slice.color }));

  return (
    <div className="h-48 w-48 shrink-0" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="repos"
            nameKey="name"
            innerRadius="58%"
            outerRadius="100%"
            paddingAngle={languages.length > 1 ? 2 : 0}
            stroke="none"
            isAnimationActive={false}
          />
          <Tooltip
            formatter={(value, name, item) => [
              `${value} ${value === 1 ? "repo" : "repos"} (${(item.payload as LanguageSlice).percent}%)`,
              name,
            ]}
            contentStyle={{ borderRadius: 8, fontSize: 13 }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
