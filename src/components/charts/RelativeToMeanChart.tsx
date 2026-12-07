"use client";

import { useMemo } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SeasonData } from "@/lib/types";
import {
  COMPARISON_YEARS,
  CURRENT_SEASON_YEAR,
  leagueContextAtRound,
  roundEntryAt,
  YEAR_DASH_PATTERNS,
  type RelativeToMeanRow,
  type RoundRange,
} from "@/lib/data";
import {
  ChartTooltipCard,
  lineStyleForYear,
  type TooltipRowItem,
} from "./ChartTooltipCard";

function RelativeTooltip({
  active,
  label,
  byYear,
  hiddenYears,
}: {
  active?: boolean;
  label?: number;
  byYear: Map<number, SeasonData>;
  hiddenYears: Set<number>;
}) {
  if (!active || label == null) return null;

  const items: TooltipRowItem[] = [];
  for (const y of COMPARISON_YEARS) {
    if (hiddenYears.has(y)) continue;
    const ctx = leagueContextAtRound(byYear.get(y), label);
    if (!ctx) continue;
    const sign = ctx.diffPts >= 0 ? "+" : "";
    const pctSign = ctx.diffPct >= 0 ? "+" : "";
    items.push({
      year: y,
      primaryText: `${sign}${ctx.diffPts.toFixed(1)} pts (${pctSign}${ctx.diffPct.toFixed(1)}%)`,
      secondaryText: `Grêmio ${ctx.gremio} pts · média outros 19: ${ctx.leagueAvg.toFixed(1)}`,
      sortValue: ctx.diffPts,
    });
  }

  const currentMatch = roundEntryAt(byYear.get(CURRENT_SEASON_YEAR), label);

  return (
    <ChartTooltipCard
      round={label}
      currentMatch={currentMatch}
      items={items}
      sortDirection="desc"
      footer="Diferença em pontos vs. média acumulada dos outros 19 times."
    />
  );
}

function yDomainFromRows(
  rows: RelativeToMeanRow[],
  hiddenYears: Set<number>
): [number, number] {
  let maxAbs = 5;
  for (const row of rows) {
    for (const y of COMPARISON_YEARS) {
      if (hiddenYears.has(y)) continue;
      const v = row[`y${y}` as const];
      if (typeof v === "number") {
        maxAbs = Math.max(maxAbs, Math.abs(v));
      }
    }
  }
  const half = Math.ceil(maxAbs / 5) * 5;
  return [-half, half];
}

type Props = {
  data: RelativeToMeanRow[];
  byYear: Map<number, SeasonData>;
  chartRange: RoundRange;
  hiddenYears: Set<number>;
  focusedYear: number | null;
};

export function RelativeToMeanChart({
  data,
  byYear,
  chartRange,
  hiddenYears,
  focusedYear,
}: Props) {
  const sliced = useMemo(
    () =>
      data.filter(
        (r) => r.round >= chartRange.start && r.round <= chartRange.end
      ),
    [data, chartRange]
  );
  const span = chartRange.end - chartRange.start + 1;
  const domain = useMemo(
    () => yDomainFromRows(sliced, hiddenYears),
    [sliced, hiddenYears]
  );
  const hasCurrentData = (byYear.get(CURRENT_SEASON_YEAR)?.rounds.length ?? 0) > 0;

  return (
    <div className="space-y-3">
      <div className="h-80 w-full min-w-0 sm:h-96">
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 640, height: 320 }}
        >
          <LineChart
            data={sliced}
            margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
            <XAxis
              dataKey="round"
              tick={{ fill: "#a1a1aa", fontSize: 11 }}
              tickCount={Math.min(10, span)}
            />
            <YAxis
              domain={domain}
              tick={{ fill: "#a1a1aa", fontSize: 11 }}
              label={{
                value: "Pts vs. média (outros 19)",
                angle: -90,
                position: "insideLeft",
                fill: "#71717a",
                fontSize: 11,
              }}
            />
            <Tooltip
              content={
                <RelativeTooltip byYear={byYear} hiddenYears={hiddenYears} />
              }
            />
            <ReferenceLine
              y={0}
              stroke="#52525b"
              strokeDasharray="6 4"
              label={{
                value: "média da liga",
                fill: "#71717a",
                fontSize: 10,
                position: "insideTopRight",
              }}
            />
            {COMPARISON_YEARS.map((y) => {
              const key = `y${y}` as const;
              const style = lineStyleForYear(
                y,
                hiddenYears,
                focusedYear,
                hasCurrentData
              );
              return (
                <Line
                  key={y}
                  type="monotone"
                  dataKey={key}
                  name={`${y}`}
                  stroke={style.stroke}
                  strokeWidth={style.strokeWidth}
                  strokeDasharray={YEAR_DASH_PATTERNS[y]}
                  dot={false}
                  activeDot={style.opacity > 0 ? { r: 4 } : false}
                  connectNulls
                  opacity={style.opacity}
                  strokeOpacity={style.opacity}
                  isAnimationActive={false}
                />
              );
            })}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
