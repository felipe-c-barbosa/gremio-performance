"use client";

import { useMemo } from "react";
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
import { AccumulatedPointsChart } from "./AccumulatedPointsChart";
import { EloComparisonChart } from "./EloComparisonChart";
import { HomeAwayComparisonChart } from "./HomeAwayComparisonChart";
import { PositionChart } from "./PositionChart";
import { RelativeToMeanChart } from "./RelativeToMeanChart";
import { RollingFormChart } from "./RollingFormChart";
import { RoundResultsChart } from "./RoundResultsChart";

type Props = {
  seasons: SeasonData[];
  byYear: Map<number, SeasonData>;
  compareRange: RoundRange | null;
  chartRange: RoundRange;
  hiddenYears: Set<number>;
  focusedYear: number | null;
};

export function DashboardCharts({
  seasons,
  byYear,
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

  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-white/10 bg-zinc-900/40 p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-white sm:text-xl">
          {isSecondHalf
            ? "Pontos acumulados no 2º turno (R20–R38)"
            : "Pontos acumulados por rodada"}
        </h2>
        <div className="mt-4">
          <AccumulatedPointsChart
            data={acc}
            byYear={byYear}
            chartRange={chartRange}
            isRangeReset={isSecondHalf}
            hiddenYears={hiddenYears}
            focusedYear={focusedYear}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-zinc-900/40 p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-white sm:text-xl">
          Posição na tabela por rodada
        </h2>
        <div className="mt-4">
          <PositionChart
            data={pos}
            byYear={byYear}
            chartRange={chartRange}
            hiddenYears={hiddenYears}
            focusedYear={focusedYear}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-zinc-900/40 p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-white sm:text-xl">
          Desempenho vs. média da Série A
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Pontos a mais (ou a menos) que a média dos outros 19 times até cada
          rodada.
        </p>
        <div className="mt-4">
          <RelativeToMeanChart
            data={relativeRows}
            byYear={byYear}
            chartRange={chartRange}
            hiddenYears={hiddenYears}
            focusedYear={focusedYear}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-zinc-900/40 p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-white sm:text-xl">
          Elo do clube por rodada
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Elo calculado localmente a partir dos jogos da Série A; tooltip mostra
          o rating e a variação após cada partida.
        </p>
        <div className="mt-4">
          <EloComparisonChart
            data={eloRows}
            byYear={byYear}
            chartRange={chartRange}
            hiddenYears={hiddenYears}
            focusedYear={focusedYear}
          />
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/10 bg-zinc-900/40 p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-white sm:text-xl">
            Casa vs. Fora (Aproveitamento)
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Comparativo de desempenho como mandante (Arena) e visitante por
            temporada.
          </p>
          <div className="mt-4">
            <HomeAwayComparisonChart
              rows={homeAwayRows}
              hiddenYears={hiddenYears}
              compareRange={compareRange}
            />
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-zinc-900/40 p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-white sm:text-xl">
            Momento no campeonato (últimos 5 jogos)
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Pontos conquistados nas últimas 5 partidas disputadas (escala de 0 a
            15 pts).
          </p>
          <div className="mt-4">
            <RollingFormChart
              data={formRows}
              byYear={byYear}
              chartRange={chartRange}
              hiddenYears={hiddenYears}
              focusedYear={focusedYear}
            />
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-white/10 bg-zinc-900/40 p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-white sm:text-xl">
          Resultado em cada rodada (V / E / D)
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Uma coluna por rodada; passe o mouse ou toque em qualquer jogo para
          inspecionar placar e mando.
        </p>
        <div className="mt-6">
          <RoundResultsChart
            byYear={byYear}
            chartRange={chartRange}
            hiddenYears={hiddenYears}
          />
        </div>
      </section>
    </div>
  );
}
