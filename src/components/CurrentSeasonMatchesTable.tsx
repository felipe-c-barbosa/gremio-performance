"use client";

import { useMemo, useState } from "react";
import type { SeasonData } from "@/lib/types";
import {
  COMPARISON_YEARS,
  CURRENT_SEASON_YEAR,
  eloDeltaAtRound,
  formatDateShortPt,
  resultColor,
  resultLabelPt,
  type ComparisonYear,
} from "@/lib/data";

type FilterKind = "all" | "H" | "A" | "W" | "D" | "L";

type Props = {
  seasons: SeasonData[];
};

const FILTERS: { id: FilterKind; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "H", label: "Casa" },
  { id: "A", label: "Fora" },
  { id: "W", label: "Vitórias" },
  { id: "D", label: "Empates" },
  { id: "L", label: "Derrotas" },
];

export function CurrentSeasonMatchesTable({ seasons }: Props) {
  const byYear = useMemo(
    () => new Map(seasons.map((s) => [s.year, s])),
    [seasons]
  );

  // Se o ano atual estiver em pré-temporada (0 jogos), abre na última temporada concluída
  const defaultYear: ComparisonYear = useMemo(() => {
    const cur = byYear.get(CURRENT_SEASON_YEAR);
    if (cur && cur.rounds.length > 0) return CURRENT_SEASON_YEAR;
    const firstWithGames = COMPARISON_YEARS.find(
      (y) => (byYear.get(y)?.rounds.length ?? 0) > 0
    );
    return firstWithGames ?? CURRENT_SEASON_YEAR;
  }, [byYear]);

  const [selectedYear, setSelectedYear] = useState<ComparisonYear>(defaultYear);
  const [filter, setFilter] = useState<FilterKind>("all");
  const [newestFirst, setNewestFirst] = useState(true);
  const [expanded, setExpanded] = useState(false);

  const season = byYear.get(selectedYear);

  const filteredRounds = useMemo(() => {
    if (!season) return [];
    const list = season.rounds.filter((r) => {
      if (filter === "all") return true;
      if (filter === "H" || filter === "A") return r.homeAway === filter;
      return r.result === filter;
    });
    return newestFirst ? [...list].reverse() : list;
  }, [season, filter, newestFirst]);

  const visibleRounds = expanded ? filteredRounds : filteredRounds.slice(0, 10);
  const hasMore = filteredRounds.length > 10;

  return (
    <section className="rounded-2xl border border-white/10 bg-zinc-900/40 p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white sm:text-xl">
            Jogos da temporada ({selectedYear})
          </h2>
          <p className="mt-0.5 text-sm text-zinc-500">
            Histórico partida a partida com placar, mando, posição e variação de
            Elo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="matches-year-select">
            Temporada
          </label>
          <select
            id="matches-year-select"
            value={selectedYear}
            onChange={(e) => {
              setSelectedYear(Number(e.target.value) as ComparisonYear);
              setExpanded(false);
            }}
            className="rounded-lg border border-white/15 bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-white focus:border-[#0E72BC] focus:outline-none"
          >
            {COMPARISON_YEARS.map((y) => {
              const count = byYear.get(y)?.rounds.length ?? 0;
              return (
                <option key={y} value={y}>
                  {y} {count === 0 ? "(pré-temporada)" : `(${count} jogos)`}
                </option>
              );
            })}
          </select>

          <button
            type="button"
            onClick={() => setNewestFirst((v) => !v)}
            className="rounded-lg border border-white/15 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-300 transition hover:border-white/30 hover:text-white"
          >
            {newestFirst ? "Mais recentes ↓" : "Rodada 1 → 38 ↑"}
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => {
              setFilter(f.id);
              setExpanded(false);
            }}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
              filter === f.id
                ? "border-[#0E72BC] bg-[#0E72BC]/20 text-[#7ec8f5]"
                : "border-white/10 bg-zinc-950/60 text-zinc-400 hover:border-white/25 hover:text-white"
            }`}
          >
            {f.label}
          </button>
        ))}
        <span className="ml-auto self-center font-mono text-xs text-zinc-500">
          {filteredRounds.length}{" "}
          {filteredRounds.length === 1 ? "jogo" : "jogos"}
        </span>
      </div>

      {visibleRounds.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-white/10 py-8 text-center text-sm text-zinc-500">
          {season && season.rounds.length === 0
            ? `Nenhuma partida disputada na temporada ${selectedYear} ainda.`
            : "Nenhum jogo corresponde ao filtro selecionado."}
        </div>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-zinc-500">
                  <th className="py-2 pr-3 font-medium">Rod.</th>
                  <th className="py-2 pr-3 font-medium">Data</th>
                  <th className="py-2 pr-3 font-medium">Mando</th>
                  <th className="py-2 pr-3 font-medium">Adversário</th>
                  <th className="py-2 pr-3 font-medium">Placar</th>
                  <th className="py-2 pr-3 font-medium">Res.</th>
                  <th className="py-2 pr-3 text-right font-medium">Pts</th>
                  <th className="py-2 pr-3 text-right font-medium">Pos.</th>
                  <th className="py-2 text-right font-medium">Elo (Δ)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {visibleRounds.map((r) => {
                  const delta = eloDeltaAtRound(season, r.round);
                  return (
                    <tr
                      key={r.round}
                      className="transition hover:bg-white/[0.03]"
                    >
                      <td className="py-2.5 pr-3 font-mono text-zinc-400">
                        R{r.round}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-zinc-400">
                        {formatDateShortPt(r.date)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            r.homeAway === "H"
                              ? "bg-[#0E72BC]/20 text-[#7ec8f5]"
                              : "bg-zinc-800 text-zinc-400"
                          }`}
                        >
                          {r.homeAway === "H" ? "Casa" : "Fora"}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-zinc-100">
                        {r.opponent}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-white">
                        {r.scoreFor} × {r.scoreAgainst}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className="inline-flex h-5 w-5 items-center justify-center rounded font-mono text-[11px] font-bold text-zinc-950"
                          style={{ backgroundColor: resultColor(r.result) }}
                        >
                          {resultLabelPt(r.result)}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono text-zinc-200">
                        {r.accumulatedPoints}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono text-zinc-300">
                        {r.tablePosition}º
                      </td>
                      <td className="py-2.5 text-right font-mono text-zinc-300">
                        {r.elo != null ? (
                          <>
                            <span>{r.elo.toFixed(1)}</span>
                            {delta != null && (
                              <span
                                className={`ml-1.5 text-[11px] ${
                                  delta > 0
                                    ? "text-[#7ec8f5]"
                                    : delta < 0
                                      ? "text-zinc-500"
                                      : "text-zinc-500"
                                }`}
                              >
                                ({delta >= 0 ? "+" : ""}
                                {delta.toFixed(1)})
                              </span>
                            )}
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {hasMore && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="rounded-lg border border-white/15 bg-zinc-950 px-4 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-[#0E72BC] hover:text-white"
              >
                {expanded
                  ? "Mostrar menos"
                  : `Ver todos os ${filteredRounds.length} jogos`}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
