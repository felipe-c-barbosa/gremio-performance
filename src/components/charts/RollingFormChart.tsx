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
  type RollingFormRow,
  type RoundRange,
} from "@/lib/data";
import {
  ChartTooltipCard,
  lineStyleForYear,
  type TooltipRowItem,
} from "./ChartTooltipCard";

function RollingFormTooltip({
  active,
  label,
  payload,
  byYear,
  hiddenYears,
}: {
  active?: boolean;
  label?: number;
  payload?: { payload?: RollingFormRow }[];
  byYear: Map<number, SeasonData>;
  hiddenYears: Set<number>;
}) {
  const row = payload?.[0]?.payload;
  if (!active || label == null || !row) return null;

  const items: TooltipRowItem[] = [];
  for (const y of COMPARISON_YEARS) {
    if (hiddenYears.has(y)) continue;
    const pts = row[`y${y}` as const];
    if (typeof pts !== "number") continue;
    const pct = Math.round((pts / 15) * 100);
    items.push({
      year: y,
      primaryText: `${pts}/15 pts (${pct}%)`,
      sortValue: pts,
    });
  }

  const currentMatch = roundEntryAt(byYear.get(CURRENT_SEASON_YEAR), label);

  return (
    <ChartTooltipCard
      round={label}
      currentMatch={currentMatch}
      items={items}
      sortDirection="desc"
      footer="Pontos somados nos últimos 5 jogos disputados até a rodada."
    />
  );
}

type Props = {
  data: RollingFormRow[];
  byYear: Map<number, SeasonData>;
  chartRange: RoundRange;
  hiddenYears: Set<number>;
  focusedYear: number | null;
};

export function RollingFormChart({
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
  const hasCurrentData = (byYear.get(CURRENT_SEASON_YEAR)?.rounds.length ?? 0) > 0;

  return (
    <div className="space-y-3">
      <div className="h-72 w-full min-w-0 sm:h-80">
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 520, height: 288 }}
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
              domain={[0, 15]}
              ticks={[0, 3, 6, 9, 12, 15]}
              tick={{ fill: "#a1a1aa", fontSize: 11 }}
              label={{
                value: "Pts nos últimos 5 jogos",
                angle: -90,
                position: "insideLeft",
                fill: "#71717a",
                fontSize: 11,
              }}
            />
            <ReferenceLine
              y={7.5}
              stroke="#52525b"
              strokeDasharray="6 4"
              label={{
                value: "50% (7,5 pts)",
                fill: "#71717a",
                fontSize: 10,
                position: "insideTopRight",
              }}
            />
            <Tooltip
              content={
                <RollingFormTooltip byYear={byYear} hiddenYears={hiddenYears} />
              }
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
        Mede a fase da equipe ao longo do campeonato a partir da 5ª rodada (soma
        de pontos nos últimos 5 jogos) — é a versão em gráfico do{" "}
        <em className="text-zinc-400">recent form</em>, comum em sites de
        estatísticas e nos indicadores de sequência (como{" "}
        <span className="font-mono text-zinc-400">V E D V V</span>) das tabelas.
      </p>
    </div>
  );
}
