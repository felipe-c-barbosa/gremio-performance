"use client";

import { useMemo } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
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
  type PositionRow,
  type RoundRange,
} from "@/lib/data";
import {
  ChartTooltipCard,
  lineStyleForYear,
  type TooltipRowItem,
} from "./ChartTooltipCard";

function PositionTooltip({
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
    const entry = roundEntryAt(byYear.get(y), label);
    if (!entry) continue;
    items.push({
      year: y,
      primaryText: `${entry.tablePosition}º`,
      sortValue: entry.tablePosition,
    });
  }

  const currentMatch = roundEntryAt(byYear.get(CURRENT_SEASON_YEAR), label);

  return (
    <ChartTooltipCard
      round={label}
      currentMatch={currentMatch}
      items={items}
      sortDirection="asc"
    />
  );
}

type Props = {
  data: PositionRow[];
  byYear: Map<number, SeasonData>;
  chartRange: RoundRange;
  hiddenYears: Set<number>;
  focusedYear: number | null;
};

export function PositionChart({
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
            {/* Faixas sutis de zona (G4 / G6 Libertadores e Z4 Rebaixamento) */}
            <ReferenceArea
              y1={1}
              y2={4}
              fill="#0E72BC"
              fillOpacity={0.09}
              ifOverflow="extendDomain"
            />
            <ReferenceArea
              y1={4}
              y2={6}
              fill="#7ec8f5"
              fillOpacity={0.04}
              ifOverflow="extendDomain"
            />
            <ReferenceArea
              y1={17}
              y2={20}
              fill="#ef4444"
              fillOpacity={0.08}
              ifOverflow="extendDomain"
            />
            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
            <XAxis
              dataKey="round"
              tick={{ fill: "#a1a1aa", fontSize: 11 }}
              tickCount={Math.min(10, span)}
            />
            <YAxis
              domain={[1, 20]}
              reversed
              allowDecimals={false}
              ticks={[1, 4, 6, 10, 14, 17, 20]}
              tick={{ fill: "#a1a1aa", fontSize: 11 }}
              label={{
                value: "Posição na tabela (1º = topo)",
                angle: -90,
                position: "insideLeft",
                fill: "#71717a",
                fontSize: 11,
              }}
            />
            <ReferenceLine
              y={4}
              stroke="#0E72BC"
              strokeOpacity={0.35}
              strokeDasharray="4 4"
            />
            <ReferenceLine
              y={17}
              stroke="#ef4444"
              strokeOpacity={0.35}
              strokeDasharray="4 4"
            />
            <Tooltip
              content={
                <PositionTooltip byYear={byYear} hiddenYears={hiddenYears} />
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
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
        <p>
          Eixo Y invertido (1º no topo). Simulação com critério oficial da CBF
          (pontos, vitórias, saldo e gols pró).
        </p>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#0E72BC]/40" />
            G4 / G6
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#ef4444]/40" />
            Z4 (17º–20º)
          </span>
        </div>
      </div>
    </div>
  );
}
