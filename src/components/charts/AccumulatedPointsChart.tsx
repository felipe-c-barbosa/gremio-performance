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
  roundEntryAt,
  YEAR_DASH_PATTERNS,
  type AccumulatedRow,
  type RoundRange,
} from "@/lib/data";
import {
  ChartTooltipCard,
  lineStyleForYear,
  type TooltipRowItem,
} from "./ChartTooltipCard";

function AccumulatedTooltip({
  active,
  label,
  payload,
  byYear,
  hiddenYears,
  isRangeReset,
}: {
  active?: boolean;
  label?: number;
  payload?: { payload?: AccumulatedRow }[];
  byYear: Map<number, SeasonData>;
  hiddenYears: Set<number>;
  isRangeReset: boolean;
}) {
  const row = payload?.[0]?.payload;
  if (!active || label == null || !row) return null;

  const items: TooltipRowItem[] = [];
  for (const y of COMPARISON_YEARS) {
    if (hiddenYears.has(y)) continue;
    const val = row[`y${y}` as const];
    if (typeof val !== "number") continue;
    items.push({
      year: y,
      primaryText: `${val} pts`,
      sortValue: val,
    });
  }

  const currentMatch = roundEntryAt(byYear.get(CURRENT_SEASON_YEAR), label);

  return (
    <ChartTooltipCard
      round={label}
      currentMatch={currentMatch}
      items={items}
      sortDirection="desc"
      footer={
        isRangeReset
          ? "Pontos somados apenas a partir da Rodada 20 (returno)."
          : undefined
      }
    />
  );
}

type Props = {
  data: AccumulatedRow[];
  byYear: Map<number, SeasonData>;
  chartRange: RoundRange;
  isRangeReset: boolean;
  hiddenYears: Set<number>;
  focusedYear: number | null;
};

export function AccumulatedPointsChart({
  data,
  byYear,
  chartRange,
  isRangeReset,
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
              label={{
                value: "Rodada",
                position: "insideBottom",
                offset: -4,
                fill: "#71717a",
                fontSize: 11,
              }}
            />
            <YAxis
              tick={{ fill: "#a1a1aa", fontSize: 11 }}
              label={{
                value: isRangeReset ? "Pontos no 2º turno" : "Pontos acumulados",
                angle: -90,
                position: "insideLeft",
                fill: "#71717a",
                fontSize: 11,
              }}
            />
            <Tooltip
              content={
                <AccumulatedTooltip
                  byYear={byYear}
                  hiddenYears={hiddenYears}
                  isRangeReset={isRangeReset}
                />
              }
            />
            {!isRangeReset && (
              <ReferenceLine
                y={45}
                stroke="#52525b"
                strokeDasharray="6 4"
                label={{
                  value: "~45 pts (permanência)",
                  fill: "#71717a",
                  fontSize: 10,
                  position: "insideTopRight",
                }}
              />
            )}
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
        {isRangeReset
          ? "Curvas zeradas no início do 2º turno (Rodada 20) para comparar diretamente a campanha de returno."
          : "Linha tracejada horizontal: ~45 pontos (referência histórica de permanência na Série A)."}{" "}
        Linha tracejada em 2021 destaca a campanha do rebaixamento.
      </p>
    </div>
  );
}
