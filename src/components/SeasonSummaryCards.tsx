import type { SeasonData } from "@/lib/types";
import {
  COMPARISON_YEARS,
  CURRENT_SEASON_YEAR,
  formatRoundRangeLabel,
  sliceSeasonByRange,
  type RoundRange,
  type SeasonSnapshot,
} from "@/lib/data";

function Card({
  snap,
  highlight,
  currentSnap,
  isFocused,
  isHidden,
  onToggleYear,
  onHoverYear,
}: {
  snap: SeasonSnapshot;
  highlight: boolean;
  currentSnap: SeasonSnapshot | null;
  isFocused: boolean;
  isHidden: boolean;
  onToggleYear: () => void;
  onHoverYear: (active: boolean) => void;
}) {
  const isPreSeasonCard = highlight && snap.played === 0;
  const pos =
    snap.position != null
      ? `${snap.position}º${snap.isSliced ? ` (R${snap.throughRound})` : ""}`
      : isPreSeasonCard
        ? "Pré-temporada"
        : "Em andamento";

  const showDeltaVsCurrent =
    !highlight &&
    currentSnap != null &&
    currentSnap.played > 0 &&
    snap.played > 0 &&
    snap.isSliced;
  const deltaPts = showDeltaVsCurrent ? currentSnap.points - snap.points : null;

  return (
    <article
      onClick={onToggleYear}
      onMouseEnter={() => onHoverYear(true)}
      onMouseLeave={() => onHoverYear(false)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onToggleYear();
        }
      }}
      title={
        isHidden
          ? `Clique para exibir ${snap.year} nos gráficos`
          : `Clique para ocultar ${snap.year} nos gráficos`
      }
      className={`cursor-pointer rounded-xl border p-4 transition sm:p-4 ${
        highlight
          ? "border-[#0E72BC] bg-[#0E72BC]/12 shadow-lg shadow-[#0E72BC]/15"
          : isFocused
            ? "border-white/40 bg-zinc-900/90"
            : "border-white/10 bg-zinc-900/45 hover:border-white/25"
      } ${isHidden ? "opacity-45" : "opacity-100"}`}
    >
      <div className="flex items-center justify-between gap-2">
        <h3
          className={`text-base font-bold ${
            highlight ? "text-[#7ec8f5]" : "text-zinc-100"
          }`}
        >
          {snap.year}
        </h3>
        {highlight ? (
          <span className="whitespace-nowrap rounded bg-[#0E72BC] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
            {isPreSeasonCard ? "em breve" : "atual"}
          </span>
        ) : deltaPts != null ? (
          <span
            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
              deltaPts > 0
                ? "bg-[#0E72BC]/20 text-[#7ec8f5]"
                : deltaPts < 0
                  ? "bg-white/10 text-zinc-300"
                  : "bg-zinc-800 text-zinc-400"
            }`}
            title={`${CURRENT_SEASON_YEAR} tem ${deltaPts >= 0 ? "+" : ""}${deltaPts} pts que ${snap.year} na R${snap.throughRound}`}
          >
            {CURRENT_SEASON_YEAR} {deltaPts >= 0 ? "+" : ""}
            {deltaPts}
          </span>
        ) : null}
      </div>

      {isPreSeasonCard ? (
        <div className="mt-3 space-y-1.5">
          <p className="font-mono text-2xl font-bold text-zinc-300">—</p>
          <p className="text-xs text-zinc-400">
            Temporada ainda não iniciada.
          </p>
          <p className="text-[11px] text-zinc-500">
            Atualização automática às terças e sextas.
          </p>
        </div>
      ) : (
        <>
          <p className="mt-2.5 font-mono text-2xl font-bold tabular-nums text-white sm:text-3xl">
            {snap.points}
            <span className="ml-1 text-sm font-normal text-zinc-500">pts</span>
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            {snap.wins}V {snap.draws}E {snap.losses}D · SG{" "}
            {snap.goalDifference >= 0 ? "+" : ""}
            {snap.goalDifference}
          </p>
          <div className="mt-2.5 space-y-1 border-t border-white/5 pt-2 text-[11px] text-zinc-500">
            <p className="flex justify-between gap-2">
              <span>Aproveitamento</span>
              <span className="font-mono text-zinc-300">
                {snap.pointsPercentage}%
              </span>
            </p>
            <p className="flex justify-between gap-2">
              <span>Posição</span>
              <span className="font-mono text-zinc-300">{pos}</span>
            </p>
            {snap.elo != null && (
              <p className="flex justify-between gap-2">
                <span>Elo</span>
                <span className="font-mono text-zinc-300">
                  {snap.elo.toFixed(1)}
                </span>
              </p>
            )}
            {snap.vsLeague && (
              <p className="flex justify-between gap-2">
                <span>Vs. liga</span>
                <span className="font-mono text-zinc-300">
                  {snap.vsLeague.diffPts >= 0 ? "+" : ""}
                  {snap.vsLeague.diffPts.toFixed(1)}
                </span>
              </p>
            )}
          </div>
        </>
      )}
    </article>
  );
}

type Props = {
  byYear: Map<number, SeasonData>;
  compareRange: RoundRange | null;
  hiddenYears: Set<number>;
  focusedYear: number | null;
  onToggleYear: (year: (typeof COMPARISON_YEARS)[number]) => void;
  onFocusYear: (year: number | null) => void;
};

export function SeasonSummaryCards({
  byYear,
  compareRange,
  hiddenYears,
  focusedYear,
  onToggleYear,
  onFocusYear,
}: Props) {
  const currentSeason = byYear.get(CURRENT_SEASON_YEAR);
  const currentSnap = currentSeason
    ? sliceSeasonByRange(currentSeason, compareRange)
    : null;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-semibold text-white">
          Resumo por temporada
        </h2>
        <p className="text-xs text-zinc-500">
          {formatRoundRangeLabel(compareRange)} · clique em um card para
          alternar nos gráficos
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {COMPARISON_YEARS.map((y) => {
          const s = byYear.get(y);
          if (!s) return null;
          const snap = sliceSeasonByRange(s, compareRange);
          return (
            <Card
              key={y}
              snap={snap}
              highlight={y === CURRENT_SEASON_YEAR}
              currentSnap={currentSnap}
              isFocused={focusedYear === y}
              isHidden={hiddenYears.has(y)}
              onToggleYear={() => onToggleYear(y)}
              onHoverYear={(active) => onFocusYear(active ? y : null)}
            />
          );
        })}
      </div>
    </section>
  );
}
