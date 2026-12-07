"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { SeasonData } from "@/lib/types";
import {
  buildAccumulatedRows,
  buildEloRows,
  buildHomeAwayStats,
  buildPositionRows,
  buildRelativeToMeanRows,
  buildRollingFormRows,
  COMPARISON_YEARS,
  CURRENT_SEASON_YEAR,
  formatRoundRangeLabel,
  latestRoundOfSeason,
  YEAR_LINE_COLORS,
  type ComparisonYear,
} from "@/lib/data";
import {
  parseEmbedSearchParams,
  resolveRangesFromViewMode,
  type ChartDefinition,
  type ViewMode,
} from "@/lib/charts.config";
import { AccumulatedPointsChart } from "@/components/charts/AccumulatedPointsChart";
import { EloComparisonChart } from "@/components/charts/EloComparisonChart";
import { HomeAwayComparisonChart } from "@/components/charts/HomeAwayComparisonChart";
import { PositionChart } from "@/components/charts/PositionChart";
import { RelativeToMeanChart } from "@/components/charts/RelativeToMeanChart";
import { RollingFormChart } from "@/components/charts/RollingFormChart";
import { RoundResultsChart } from "@/components/charts/RoundResultsChart";

type Props = {
  chart: ChartDefinition;
  seasons: SeasonData[];
};

export function EmbedChartView({ chart, seasons }: Props) {
  const byYear = useMemo(
    () => new Map(seasons.map((s) => [s.year, s])),
    [seasons]
  );

  const currentRound = latestRoundOfSeason(byYear.get(CURRENT_SEASON_YEAR));
  const hasActiveProgress = currentRound > 0 && currentRound < 38;

  const [viewMode, setViewMode] = useState<ViewMode>(
    hasActiveProgress ? "through-current" : "full"
  );
  const [zoomXAxis, setZoomXAxis] = useState<boolean>(hasActiveProgress);
  const [hiddenYears, setHiddenYears] = useState<Set<number>>(() => new Set());
  const [focusedYear, setFocusedYear] = useState<number | null>(null);

  // Lê query params apenas após a hidratação para evitar mismatch com o HTML estático (`output: "export"`).
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (!params.toString()) return;
    const parsed = parseEmbedSearchParams(params, hasActiveProgress);
    setViewMode(parsed.viewMode);
    setZoomXAxis(parsed.zoomXAxis);
    setHiddenYears(new Set(parsed.hiddenYears));
  }, [hasActiveProgress]);

  const { compareRange, chartRange } = useMemo(
    () => resolveRangesFromViewMode(viewMode, zoomXAxis, currentRound),
    [viewMode, zoomXAxis, currentRound]
  );

  const isSecondHalf = compareRange != null && compareRange.start > 1;

  const toggleYear = useCallback((year: ComparisonYear) => {
    setHiddenYears((prev) => {
      const next = new Set(prev);
      if (next.has(year)) next.delete(year);
      else next.add(year);
      return next;
    });
  }, []);

  const acc = useMemo(
    () => buildAccumulatedRows(seasons, isSecondHalf ? compareRange : null),
    [seasons, isSecondHalf, compareRange]
  );
  const pos = useMemo(() => buildPositionRows(seasons), [seasons]);
  const relativeRows = useMemo(
    () => buildRelativeToMeanRows(seasons),
    [seasons]
  );
  const eloRows = useMemo(() => buildEloRows(seasons), [seasons]);
  const formRows = useMemo(() => buildRollingFormRows(seasons, 5), [seasons]);
  const homeAwayRows = useMemo(
    () => buildHomeAwayStats(seasons, compareRange),
    [seasons, compareRange]
  );

  const headingTitle =
    chart.slug === "pontos" && isSecondHalf
      ? "Pontos acumulados no 2º turno (R20–R38)"
      : chart.title;

  return (
    <main className="min-h-screen bg-[#09090b] p-3 text-zinc-100 sm:p-4">
      <div className="mx-auto flex max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/45">
        {/* Faixa tricolor superior */}
        <div className="flex h-1 w-full">
          <span className="flex-1 bg-[#1ca9e6]" />
          <span className="w-16 bg-zinc-950" />
          <span className="flex-1 bg-white" />
        </div>

        <div className="p-4 sm:p-5">
          {/* Cabeçalho compacto */}
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[#7ec8f5]">
                Grêmio no Brasileirão · Série A
              </p>
              <h1 className="mt-0.5 text-base font-semibold text-white sm:text-lg">
                {headingTitle}
              </h1>
            </div>
            <span className="rounded-full border border-white/10 bg-zinc-950/80 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300">
              {formatRoundRangeLabel(compareRange)}
            </span>
          </div>

          {/* Gráfico */}
          <div className="mt-4">
            {chart.slug === "pontos" && (
              <AccumulatedPointsChart
                data={acc}
                byYear={byYear}
                chartRange={chartRange}
                isRangeReset={isSecondHalf}
                hiddenYears={hiddenYears}
                focusedYear={focusedYear}
              />
            )}
            {chart.slug === "posicao" && (
              <PositionChart
                data={pos}
                byYear={byYear}
                chartRange={chartRange}
                hiddenYears={hiddenYears}
                focusedYear={focusedYear}
              />
            )}
            {chart.slug === "vs-media" && (
              <RelativeToMeanChart
                data={relativeRows}
                byYear={byYear}
                chartRange={chartRange}
                hiddenYears={hiddenYears}
                focusedYear={focusedYear}
              />
            )}
            {chart.slug === "elo" && (
              <EloComparisonChart
                data={eloRows}
                byYear={byYear}
                chartRange={chartRange}
                hiddenYears={hiddenYears}
                focusedYear={focusedYear}
              />
            )}
            {chart.slug === "casa-fora" && (
              <HomeAwayComparisonChart
                rows={homeAwayRows}
                hiddenYears={hiddenYears}
                compareRange={compareRange}
              />
            )}
            {chart.slug === "momento" && (
              <RollingFormChart
                data={formRows}
                byYear={byYear}
                chartRange={chartRange}
                hiddenYears={hiddenYears}
                focusedYear={focusedYear}
              />
            )}
            {chart.slug === "resultados" && (
              <RoundResultsChart
                byYear={byYear}
                chartRange={chartRange}
                hiddenYears={hiddenYears}
              />
            )}
          </div>

          {/* Pílulas discretas de temporada + crédito */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {COMPARISON_YEARS.map((y) => {
                const off = hiddenYears.has(y);
                const focused = focusedYear === y;
                const isCurrent = y === CURRENT_SEASON_YEAR;
                return (
                  <button
                    key={y}
                    type="button"
                    onClick={() => toggleYear(y)}
                    onMouseEnter={() => setFocusedYear(y)}
                    onMouseLeave={() => setFocusedYear(null)}
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition ${
                      off
                        ? "border-zinc-800 text-zinc-600 line-through opacity-50"
                        : focused
                          ? "border-white bg-white/10 text-white"
                          : isCurrent
                            ? "border-[#0E72BC] bg-[#0E72BC]/15 text-[#7ec8f5]"
                            : "border-white/15 bg-zinc-950/60 text-zinc-300 hover:border-white/35"
                    }`}
                  >
                    <span
                      className="inline-block h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor: off ? "#3f3f46" : YEAR_LINE_COLORS[y],
                      }}
                    />
                    {y}
                  </button>
                );
              })}
            </div>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-[#7ec8f5] underline-offset-2 hover:underline"
            >
              Abrir dashboard completo ↗
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
