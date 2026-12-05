"use client";

import type { RoundEntry } from "@/lib/types";
import {
  CURRENT_SEASON_YEAR,
  formatDateShortPt,
  resultColor,
  resultLabelPt,
  YEAR_LINE_COLORS,
  type ComparisonYear,
} from "@/lib/data";

export type TooltipRowItem = {
  year: ComparisonYear;
  primaryText: string;
  secondaryText?: string;
  sortValue: number;
};

type Props = {
  round: number;
  currentMatch?: RoundEntry | null;
  items: TooltipRowItem[];
  sortDirection?: "desc" | "asc";
  footer?: string;
};

export function ChartTooltipCard({
  round,
  currentMatch,
  items,
  sortDirection = "desc",
  footer,
}: Props) {
  if (items.length === 0) return null;

  const sorted = [...items].sort((a, b) =>
    sortDirection === "desc"
      ? b.sortValue - a.sortValue
      : a.sortValue - b.sortValue
  );

  return (
    <div className="min-w-[190px] rounded-xl border border-white/15 bg-zinc-950/95 px-3 py-2.5 text-xs shadow-2xl backdrop-blur">
      <div className="mb-1.5 border-b border-white/10 pb-1.5">
        <p className="font-semibold text-white">Rodada {round}</p>
        {currentMatch && (
          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-zinc-300">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: resultColor(currentMatch.result) }}
            />
            <span>
              {CURRENT_SEASON_YEAR}: Grêmio {currentMatch.scoreFor}×
              {currentMatch.scoreAgainst} {currentMatch.opponent} (
              {currentMatch.homeAway === "H" ? "C" : "F"}) ·{" "}
              {resultLabelPt(currentMatch.result)} ·{" "}
              {formatDateShortPt(currentMatch.date)}
            </span>
          </p>
        )}
      </div>
      <ul className="space-y-1">
        {sorted.map((item) => (
          <li key={item.year} className="tabular-nums">
            <div className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 font-semibold">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: YEAR_LINE_COLORS[item.year] }}
                />
                <span
                  className={
                    item.year === CURRENT_SEASON_YEAR
                      ? "text-[#7ec8f5]"
                      : "text-zinc-200"
                  }
                >
                  {item.year}
                </span>
              </span>
              <span className="font-mono text-zinc-100">
                {item.primaryText}
              </span>
            </div>
            {item.secondaryText && (
              <p className="pl-3.5 text-[10px] text-zinc-400">
                {item.secondaryText}
              </p>
            )}
          </li>
        ))}
      </ul>
      {footer && (
        <p className="mt-2 border-t border-white/10 pt-1.5 text-[10px] text-zinc-500">
          {footer}
        </p>
      )}
    </div>
  );
}

/** Calcula estilo de linha consistente para todos os gráficos comparativos. */
export function lineStyleForYear(
  year: ComparisonYear,
  hiddenYears: Set<number>,
  focusedYear: number | null,
  hasCurrentData: boolean
): {
  opacity: number;
  strokeWidth: number;
  stroke: string;
} {
  if (hiddenYears.has(year)) {
    return { opacity: 0, strokeWidth: 0, stroke: YEAR_LINE_COLORS[year] };
  }
  const isCurrent = year === CURRENT_SEASON_YEAR;
  const isLatestHistorical = !hasCurrentData && year === 2026;
  const isFocused = focusedYear === year;
  const anotherFocused = focusedYear != null && focusedYear !== year;

  if (isFocused) {
    return {
      opacity: 1,
      strokeWidth: 3,
      stroke: isCurrent ? "#38bdf8" : YEAR_LINE_COLORS[year],
    };
  }
  if (anotherFocused) {
    return {
      opacity: 0.16,
      strokeWidth: isCurrent ? 2.5 : 1.25,
      stroke: YEAR_LINE_COLORS[year],
    };
  }
  return {
    opacity: isCurrent || isLatestHistorical ? 1 : 0.82,
    strokeWidth: isCurrent ? 3 : isLatestHistorical ? 2.25 : 1.5,
    stroke: YEAR_LINE_COLORS[year],
  };
}
