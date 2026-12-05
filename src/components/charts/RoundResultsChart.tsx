"use client";

import { useState } from "react";
import type { RoundEntry, SeasonData } from "@/lib/types";
import {
  COMPARISON_YEARS,
  CURRENT_SEASON_YEAR,
  formatDateShortPt,
  resultColor,
  resultLabelPt,
  type RoundRange,
} from "@/lib/data";

type SelectedCell = {
  year: number;
  round: number;
  entry: RoundEntry | null;
};

function RoundStrip({
  season,
  chartRange,
  selectedRound,
  selectedYear,
  onSelect,
}: {
  season: SeasonData;
  chartRange: RoundRange;
  selectedRound: number | null;
  selectedYear: number | null;
  onSelect: (cell: SelectedCell | null) => void;
}) {
  const byRound = new Map(season.rounds.map((r) => [r.round, r]));
  const cells = [];

  for (let r = chartRange.start; r <= chartRange.end; r++) {
    const row = byRound.get(r) ?? null;
    const isSelected = selectedRound === r && selectedYear === season.year;
    const isSameRoundHighlight = selectedRound === r && selectedYear !== season.year;

    cells.push(
      <button
        key={r}
        type="button"
        onMouseEnter={() => onSelect({ year: season.year, round: r, entry: row })}
        onFocus={() => onSelect({ year: season.year, round: r, entry: row })}
        onClick={() => onSelect({ year: season.year, round: r, entry: row })}
        aria-label={
          row
            ? `${season.year} Rodada ${r}: ${resultLabelPt(row.result)} ${row.scoreFor}x${row.scoreAgainst} ${row.opponent}`
            : `${season.year} Rodada ${r}: sem jogo`
        }
        className={`relative flex min-h-[28px] min-w-0 flex-1 items-end justify-center rounded-sm pb-1 transition ${
          isSelected
            ? "z-10 ring-2 ring-white"
            : isSameRoundHighlight
              ? "ring-1 ring-white/40"
              : "hover:brightness-110"
        }`}
        style={{
          backgroundColor: row ? resultColor(row.result) : "#27272a",
          opacity: row ? 1 : 0.35,
        }}
      >
        {row?.homeAway === "H" && (
          <span
            className="h-1 w-1 rounded-full bg-zinc-950/70"
            title="Jogo em casa"
          />
        )}
      </button>
    );
  }
  return <div className="flex w-full gap-0.5">{cells}</div>;
}

type Props = {
  byYear: Map<number, SeasonData>;
  chartRange: RoundRange;
  hiddenYears: Set<number>;
};

export function RoundResultsChart({ byYear, chartRange, hiddenYears }: Props) {
  const [selected, setSelected] = useState<SelectedCell | null>(null);

  const visibleYears = COMPARISON_YEARS.filter((y) => !hiddenYears.has(y));

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {visibleYears.map((y) => {
          const s = byYear.get(y);
          if (!s) return null;
          const isCurrent = y === CURRENT_SEASON_YEAR;
          return (
            <div key={y} className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-sm font-semibold ${
                    isCurrent ? "text-[#7ec8f5]" : "text-zinc-300"
                  }`}
                >
                  {y}
                  {isCurrent && s.rounds.length === 0 && (
                    <span className="ml-2 text-xs font-normal text-zinc-500">
                      (pré-temporada)
                    </span>
                  )}
                </span>
                <span className="font-mono text-xs text-zinc-500">
                  {chartRange.start} → {chartRange.end}
                </span>
              </div>
              <RoundStrip
                season={s}
                chartRange={chartRange}
                selectedRound={selected?.round ?? null}
                selectedYear={selected?.year ?? null}
                onSelect={setSelected}
              />
            </div>
          );
        })}
      </div>

      {/* Painel de detalhe interativo (desktop hover + mobile click) */}
      <div className="min-h-[44px] rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 text-xs">
        {selected?.entry ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-semibold text-[#7ec8f5]">
                {selected.year} · R{selected.round}
              </span>
              <span
                className="rounded px-1.5 py-0.5 font-mono text-[11px] font-bold text-zinc-950"
                style={{ backgroundColor: resultColor(selected.entry.result) }}
              >
                {resultLabelPt(selected.entry.result)}
              </span>
              <span className="font-medium text-white">
                Grêmio {selected.entry.scoreFor}×{selected.entry.scoreAgainst}{" "}
                {selected.entry.opponent}
              </span>
              <span className="text-zinc-400">
                ({selected.entry.homeAway === "H" ? "Casa" : "Fora"} ·{" "}
                {formatDateShortPt(selected.entry.date)})
              </span>
            </div>
            <div className="flex items-center gap-3 font-mono text-zinc-300">
              <span>{selected.entry.accumulatedPoints} pts</span>
              <span>{selected.entry.tablePosition}º lugar</span>
              {selected.entry.elo != null && (
                <span>Elo {selected.entry.elo.toFixed(1)}</span>
              )}
            </div>
          </div>
        ) : selected ? (
          <p className="text-zinc-500">
            {selected.year} · Rodada {selected.round}: sem partida registrada.
          </p>
        ) : (
          <p className="text-zinc-500">
            Passe o mouse ou toque em qualquer bloco para ver placar, adversário,
            mando de campo e posição naquela rodada.
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-zinc-500">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm bg-[#22c55e]" /> Vitória
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm bg-[#eab308]" /> Empate
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm bg-[#ef4444]" /> Derrota
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm bg-[#27272a]" /> Sem jogo
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-flex h-3 w-3 items-end justify-center rounded-sm bg-zinc-400 pb-0.5">
            <span className="h-1 w-1 rounded-full bg-zinc-950" />
          </span>
          Ponto na base = jogo em Casa
        </span>
      </div>
    </div>
  );
}
