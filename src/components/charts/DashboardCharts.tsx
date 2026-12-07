"use client";

import { useMemo, useRef, type ReactNode } from "react";
import type { SeasonData } from "@/lib/types";
import {
  buildAccumulatedRows,
  buildEloRows,
  buildHomeAwayStats,
  buildPositionRows,
  buildRelativeToMeanRows,
  buildRollingFormRows,
  type RoundRange,
} from "@/lib/data";
import type { ChartSlug, ViewMode } from "@/lib/charts.config";
import { AccumulatedPointsChart } from "./AccumulatedPointsChart";
import { ChartShareButton } from "./ChartShareModal";
import { EloComparisonChart } from "./EloComparisonChart";
import { HomeAwayComparisonChart } from "./HomeAwayComparisonChart";
import { PositionChart } from "./PositionChart";
import { RelativeToMeanChart } from "./RelativeToMeanChart";
import { RollingFormChart } from "./RollingFormChart";
import { RoundResultsChart } from "./RoundResultsChart";

type ChartCardProps = {
  slug: ChartSlug;
  title: string;
  subtitle?: string;
  viewMode: ViewMode;
  zoomXAxis: boolean;
  compareRange: RoundRange | null;
  chartRange: RoundRange;
  hiddenYears: Set<number>;
  byYear: Map<number, SeasonData>;
  children: ReactNode;
};

function ChartCard({
  slug,
  title,
  subtitle,
  viewMode,
  zoomXAxis,
  compareRange,
  chartRange,
  hiddenYears,
  byYear,
  children,
}: ChartCardProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <section className="rounded-2xl border border-white/10 bg-zinc-900/40 p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white sm:text-xl">
            {title}
          </h2>
          {subtitle && <p className="mt-1 text-sm text-zinc-500">{subtitle}</p>}
        </div>
        <ChartShareButton
          slug={slug}
          headingTitle={title}
          viewMode={viewMode}
          zoomXAxis={zoomXAxis}
          compareRange={compareRange}
          chartRange={chartRange}
          hiddenYears={hiddenYears}
          byYear={byYear}
          getChartContainer={() => containerRef.current}
        />
      </div>
      <div ref={containerRef} className="mt-4">
        {children}
      </div>
    </section>
  );
}

type Props = {
  seasons: SeasonData[];
  byYear: Map<number, SeasonData>;
  viewMode: ViewMode;
  zoomXAxis: boolean;
  compareRange: RoundRange | null;
  chartRange: RoundRange;
  hiddenYears: Set<number>;
  focusedYear: number | null;
};

export function DashboardCharts({
  seasons,
  byYear,
  viewMode,
  zoomXAxis,
  compareRange,
  chartRange,
  hiddenYears,
  focusedYear,
}: Props) {
  const isSecondHalf = compareRange != null && compareRange.start > 1;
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

  const shared = {
    viewMode,
    zoomXAxis,
    compareRange,
    chartRange,
    hiddenYears,
    byYear,
  };

  return (
    <div className="space-y-10">
      <ChartCard
        {...shared}
        slug="pontos"
        title={
          isSecondHalf
            ? "Pontos acumulados no 2º turno (R20–R38)"
            : "Pontos acumulados por rodada"
        }
      >
        <AccumulatedPointsChart
          data={acc}
          byYear={byYear}
          chartRange={chartRange}
          isRangeReset={isSecondHalf}
          hiddenYears={hiddenYears}
          focusedYear={focusedYear}
        />
      </ChartCard>

      <ChartCard
        {...shared}
        slug="posicao"
        title="Posição na tabela por rodada"
      >
        <PositionChart
          data={pos}
          byYear={byYear}
          chartRange={chartRange}
          hiddenYears={hiddenYears}
          focusedYear={focusedYear}
        />
      </ChartCard>

      <ChartCard
        {...shared}
        slug="vs-media"
        title="Desempenho vs. média da Série A"
        subtitle="Pontos a mais (ou a menos) que a média dos outros 19 times até cada rodada."
      >
        <RelativeToMeanChart
          data={relativeRows}
          byYear={byYear}
          chartRange={chartRange}
          hiddenYears={hiddenYears}
          focusedYear={focusedYear}
        />
      </ChartCard>

      <ChartCard
        {...shared}
        slug="elo"
        title="Elo do clube por rodada"
        subtitle="Elo calculado localmente a partir dos jogos da Série A; tooltip mostra o rating e a variação após cada partida."
      >
        <EloComparisonChart
          data={eloRows}
          byYear={byYear}
          chartRange={chartRange}
          hiddenYears={hiddenYears}
          focusedYear={focusedYear}
        />
      </ChartCard>

      <div className="grid gap-10 lg:grid-cols-2">
        <ChartCard
          {...shared}
          slug="casa-fora"
          title="Casa vs. Fora (Aproveitamento)"
          subtitle="Comparativo de desempenho como mandante (Arena) e visitante por temporada."
        >
          <HomeAwayComparisonChart
            rows={homeAwayRows}
            hiddenYears={hiddenYears}
            compareRange={compareRange}
          />
        </ChartCard>

        <ChartCard
          {...shared}
          slug="momento"
          title="Momento no campeonato (últimos 5 jogos)"
          subtitle="Pontos conquistados nas últimas 5 partidas disputadas (escala de 0 a 15 pts)."
        >
          <RollingFormChart
            data={formRows}
            byYear={byYear}
            chartRange={chartRange}
            hiddenYears={hiddenYears}
            focusedYear={focusedYear}
          />
        </ChartCard>
      </div>

      <ChartCard
        {...shared}
        slug="resultados"
        title="Resultado em cada rodada (V / E / D)"
        subtitle="Uma coluna por rodada; passe o mouse ou toque em qualquer jogo para inspecionar placar e mando."
      >
        <RoundResultsChart
          byYear={byYear}
          chartRange={chartRange}
          hiddenYears={hiddenYears}
        />
      </ChartCard>
    </div>
  );
}
