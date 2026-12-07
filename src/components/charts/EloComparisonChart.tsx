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
  ELO_BASELINE,
  eloAtRound,
  eloDeltaAtRound,
  roundEntryAt,
  YEAR_DASH_PATTERNS,
  type EloRow,
  type RoundRange,
} from "@/lib/data";
import {
  ChartTooltipCard,
  lineStyleForYear,
  type TooltipRowItem,
} from "./ChartTooltipCard";

function EloTooltip({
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
    const season = byYear.get(y);
    const elo = eloAtRound(season, label);
    if (elo == null) continue;
    const delta = eloDeltaAtRound(season, label);
    items.push({
      year: y,
      primaryText: elo.toFixed(2),
      secondaryText:
        delta != null
          ? `Variação na rodada: ${delta >= 0 ? "+" : ""}${delta.toFixed(2)}`
          : undefined,
      sortValue: elo,
    });
  }

  const currentMatch = roundEntryAt(byYear.get(CURRENT_SEASON_YEAR), label);

  return (
    <ChartTooltipCard
      round={label}
      currentMatch={currentMatch}
      items={items}
      sortDirection="desc"
      footer="Elo local (K=20, inicial 1000, warm-up desde 2018)."
    />
  );
}

function yDomainFromRows(
  rows: EloRow[],
  hiddenYears: Set<number>
): [number, number] {
  let min = Infinity;
  let max = -Infinity;
  for (const row of rows) {
    for (const y of COMPARISON_YEARS) {
      if (hiddenYears.has(y)) continue;
      const v = row[`y${y}` as const];
      if (typeof v === "number") {
        min = Math.min(min, v);
        max = Math.max(max, v);
      }
    }
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return [900, 1200];
  }
  const pad = 20;
  return [Math.floor(min - pad), Math.ceil(max + pad)];
}

type Props = {
  data: EloRow[];
  byYear: Map<number, SeasonData>;
  chartRange: RoundRange;
  hiddenYears: Set<number>;
  focusedYear: number | null;
};

export function EloComparisonChart({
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
                value: "Elo",
                angle: -90,
                position: "insideLeft",
                fill: "#71717a",
                fontSize: 11,
              }}
            />
            <Tooltip
              content={<EloTooltip byYear={byYear} hiddenYears={hiddenYears} />}
            />
            <ReferenceLine
              y={ELO_BASELINE}
              stroke="#52525b"
              strokeDasharray="6 4"
              label={{
                value: `${ELO_BASELINE} base`,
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
      <p className="text-xs text-zinc-500">
        Método descrito em{" "}
        <a
          className="text-[#7ec8f5] underline-offset-2 hover:underline"
          href="https://www.yurimalheiros.com/elo-brasileirao/"
          target="_blank"
          rel="noreferrer"
        >
          yurimalheiros.com/elo-brasileirao
        </a>{" "}
        (K=20, inicial 1000, sem mando). Warm-up a partir de 2018 (OpenFootball).
      </p>
    </div>
  );
}
