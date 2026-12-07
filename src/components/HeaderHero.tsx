import type { SeasonData } from "@/lib/types";
import {
  CURRENT_SEASON_YEAR,
  EXCLUDED_YEARS,
  formatDateTimePt,
  formatHistoricalYearsList,
  latestRoundAcross,
  latestRoundOfSeason,
} from "@/lib/data";

type Props = {
  seasons: SeasonData[];
  postCount?: number;
};

export function HeaderHero({ seasons, postCount = 0 }: Props) {
  const current = seasons.find((s) => s.year === CURRENT_SEASON_YEAR);
  const currentRound = latestRoundOfSeason(current);
  const isPreSeason = currentRound === 0;
  const maxRound = latestRoundAcross(seasons);
  const excludedLabel = EXCLUDED_YEARS.map(
    (e) => `${e.year} na ${e.reason}`
  ).join(", ");

  return (
    <header className="relative border-b border-white/10 pb-8">
      {/* Faixa tricolor minimalista no topo */}
      <div className="mb-6 flex h-1 w-24 overflow-hidden rounded-full">
        <span className="flex-1 bg-[#0E72BC]" />
        <span className="w-4 bg-zinc-950" />
        <span className="flex-1 bg-white" />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#7ec8f5]">
          Brasileirão Série A
        </p>
        {isPreSeason ? (
          <span className="rounded-full border border-[#0E72BC]/50 bg-[#0E72BC]/15 px-2.5 py-0.5 text-xs font-medium text-[#7ec8f5]">
            Pré-temporada {CURRENT_SEASON_YEAR}
          </span>
        ) : (
          <span className="rounded-full border border-[#0E72BC]/50 bg-[#0E72BC]/15 px-2.5 py-0.5 text-xs font-medium text-[#7ec8f5]">
            Rodada {currentRound} de 38
          </span>
        )}
      </div>

      <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl md:text-5xl">
        Grêmio: {CURRENT_SEASON_YEAR} vs temporadas anteriores
      </h1>

      <p className="mt-4 max-w-2xl text-base text-zinc-400 sm:text-lg">
        Pontos, posição na tabela, Elo, mando de campo e momento no campeonato —
        comparando <strong className="text-white">{CURRENT_SEASON_YEAR}</strong>{" "}
        com{" "}
        <strong className="text-zinc-200">{formatHistoricalYearsList()}</strong>
        {excludedLabel ? ` (${excludedLabel}, fora do recorte).` : "."}
      </p>

      <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-4 text-sm">
        <div>
          <dt className="text-zinc-500">Status ({CURRENT_SEASON_YEAR})</dt>
          <dd className="font-mono text-base text-white">
            {isPreSeason
              ? "Aguardando 1ª rodada"
              : `${current?.summary.played ?? 0} jogos · ${current?.summary.points ?? 0} pts`}
          </dd>
        </div>
        <div>
          <dt className="text-zinc-500">Rodadas no histórico</dt>
          <dd className="font-mono text-base text-zinc-200">
            1–{maxRound || "—"}
          </dd>
        </div>
        <div>
          <dt className="text-zinc-500">
            Atualização ({CURRENT_SEASON_YEAR})
          </dt>
          <dd className="font-mono text-base text-zinc-200">
            {current?.updatedAt
              ? formatDateTimePt(current.updatedAt)
              : "Pré-temporada"}
          </dd>
        </div>
        {postCount > 0 && (
          <div className="flex items-end">
            <a
              href="#textos"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-zinc-900/70 px-3 py-1 text-xs font-medium text-zinc-200 transition hover:border-[#0E72BC] hover:text-[#7ec8f5]"
            >
              <span>
                Textos no Gremismo ({postCount})
              </span>
              <span aria-hidden="true">↓</span>
            </a>
          </div>
        )}
      </dl>
    </header>
  );
}
