"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatRoundRangeLabel,
  type HomeAwaySeasonRow,
  type RoundRange,
} from "@/lib/data";

function HomeAwayTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload?: HomeAwaySeasonRow }[];
}) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;

  return (
    <div className="min-w-[210px] rounded-xl border border-white/15 bg-zinc-950/95 px-3 py-2.5 text-xs shadow-2xl backdrop-blur">
      <p className="mb-1.5 border-b border-white/10 pb-1 font-semibold text-white">
        Temporada {row.year}
      </p>
      <div className="space-y-1.5 tabular-nums">
        <div>
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 font-semibold text-[#7ec8f5]">
              <span className="inline-block h-2 w-2 rounded-sm bg-[#0E72BC]" />
              Casa (Mandante)
            </span>
            <span className="font-mono text-white">
              {row.home.played > 0 ? `${row.home.pointsPct}%` : "—"}
            </span>
          </div>
          {row.home.played > 0 && (
            <p className="pl-3.5 text-[10px] text-zinc-400">
              {row.home.wins}V {row.home.draws}E {row.home.losses}D ·{" "}
              {row.home.pointsPerGame.toFixed(2)} pts/jogo · SG{" "}
              {row.home.goalDifference >= 0 ? "+" : ""}
              {row.home.goalDifference}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 font-semibold text-zinc-200">
              <span className="inline-block h-2 w-2 rounded-sm bg-zinc-200" />
              Fora (Visitante)
            </span>
            <span className="font-mono text-white">
              {row.away.played > 0 ? `${row.away.pointsPct}%` : "—"}
            </span>
          </div>
          {row.away.played > 0 && (
            <p className="pl-3.5 text-[10px] text-zinc-400">
              {row.away.wins}V {row.away.draws}E {row.away.losses}D ·{" "}
              {row.away.pointsPerGame.toFixed(2)} pts/jogo · SG{" "}
              {row.away.goalDifference >= 0 ? "+" : ""}
              {row.away.goalDifference}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

type Props = {
  rows: HomeAwaySeasonRow[];
  hiddenYears: Set<number>;
  compareRange: RoundRange | null;
};

export function HomeAwayComparisonChart({
  rows,
  hiddenYears,
  compareRange,
}: Props) {
  const visibleRows = useMemo(
    () =>
      rows
        .filter((r) => !hiddenYears.has(r.year))
        .filter((r) => r.home.played > 0 || r.away.played > 0),
    [rows, hiddenYears]
  );

  if (visibleRows.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        Nenhuma temporada visível com partidas registradas para o recorte atual.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="h-72 w-full min-w-0 sm:h-80">
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 520, height: 288 }}
        >
          <BarChart
            data={visibleRows}
            margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
            barGap={4}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
            <XAxis
              dataKey="year"
              tick={{ fill: "#a1a1aa", fontSize: 12 }}
            />
            <YAxis
              domain={[0, 100]}
              tickFormatter={(v: number) => `${v}%`}
              tick={{ fill: "#a1a1aa", fontSize: 11 }}
              label={{
                value: "Aproveitamento (%)",
                angle: -90,
                position: "insideLeft",
                fill: "#71717a",
                fontSize: 11,
              }}
            />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.04)" }}
              content={<HomeAwayTooltip />}
            />
            <Bar
              dataKey="homePct"
              name="Casa"
              fill="#0E72BC"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
              isAnimationActive={false}
            />
            <Bar
              dataKey="awayPct"
              name="Fora"
              fill="#e4e4e7"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#0E72BC]" />
            Mandante (Casa)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-zinc-200" />
            Visitante (Fora)
          </span>
        </div>
        <span>{formatRoundRangeLabel(compareRange)}</span>
      </div>
    </div>
  );
}
