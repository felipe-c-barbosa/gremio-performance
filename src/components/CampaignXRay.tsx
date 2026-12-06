import type { CampaignXRayData } from "@/lib/data";
import { formatDateShortPt, resultColor, resultLabelPt } from "@/lib/data";

type Props = {
  xray: CampaignXRayData;
};

export function CampaignXRay({ xray }: Props) {
  if (xray.mode === "pre-season") {
    return (
      <section className="rounded-2xl border border-[#0E72BC]/40 bg-gradient-to-br from-[#0E72BC]/12 via-zinc-950 to-zinc-950 p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#0E72BC]" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#7ec8f5]">
                Modo Pré-temporada · Brasileirão {xray.currentYear}
              </h2>
            </div>
            <p className="text-lg font-semibold text-white sm:text-xl">
              Pronto para a estreia do Tricolor em {xray.currentYear}
            </p>
            <p className="max-w-2xl text-sm text-zinc-400">
              Assim que a 1ª rodada começar, este painel exibirá o último jogo, o
              momento nos últimos 5 jogos, o ranking do início de campanha e a
              projeção para 38 rodadas — comparando todas as temporadas na mesma
              rodada.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:min-w-[360px]">
            {xray.lastCompleted && (
              <div className="rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5">
                <p className="text-[11px] uppercase tracking-wide text-zinc-500">
                  Última ({xray.lastCompleted.year})
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-white">
                  {xray.lastCompleted.points} pts
                </p>
                <p className="text-xs text-zinc-400">
                  {xray.lastCompleted.position != null
                    ? `${xray.lastCompleted.position}º lugar`
                    : "—"}
                </p>
              </div>
            )}
            {xray.bestHistorical && (
              <div className="rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5">
                <p className="text-[11px] uppercase tracking-wide text-zinc-500">
                  Melhor ({xray.bestHistorical.year})
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-[#7ec8f5]">
                  {xray.bestHistorical.points} pts
                </p>
                <p className="text-xs text-zinc-400">
                  {xray.bestHistorical.position != null
                    ? `${xray.bestHistorical.position}º lugar`
                    : "—"}
                </p>
              </div>
            )}
            {xray.historicalMedianPoints != null && (
              <div className="col-span-2 rounded-xl border border-white/10 bg-zinc-950/80 px-3.5 py-2.5 sm:col-span-1">
                <p className="text-[11px] uppercase tracking-wide text-zinc-500">
                  Mediana histórica
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-zinc-100">
                  {Number.isInteger(xray.historicalMedianPoints)
                    ? xray.historicalMedianPoints
                    : xray.historicalMedianPoints.toFixed(1)}{" "}
                  pts
                </p>
                <p className="text-xs text-zinc-400">
                  {xray.historicalAvgPoints != null
                    ? `média ${xray.historicalAvgPoints.toFixed(1)} pts`
                    : "pts / temporada"}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  const { lastMatch, recentForm, rankAtRound, projectedPoints38, distanceTo45 } =
    xray;
  const venue = lastMatch.homeAway === "H" ? "Casa" : "Fora";
  const eloDeltaLabel =
    lastMatch.eloDelta != null
      ? `${lastMatch.eloDelta >= 0 ? "+" : ""}${lastMatch.eloDelta.toFixed(1)} Elo`
      : null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[#7ec8f5]">
          Raio-X · {xray.currentYear} (Rodada {xray.currentRound})
        </h2>
        {xray.position != null && (
          <span className="font-mono text-xs text-zinc-400">
            {xray.position}º lugar · {xray.points} pts ({xray.pointsPercentage}%)
          </span>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* 1. Última partida */}
        <article className="rounded-xl border border-[#0E72BC]/40 bg-[#0E72BC]/10 p-4">
          <p className="text-xs text-zinc-400">
            Último jogo · R{lastMatch.round} ({formatDateShortPt(lastMatch.date)})
          </p>
          <p className="mt-1.5 text-base font-semibold text-white">
            Grêmio {lastMatch.scoreFor}×{lastMatch.scoreAgainst}{" "}
            <span className="text-zinc-200">{lastMatch.opponent}</span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span
              className="rounded px-1.5 py-0.5 font-mono font-semibold text-zinc-950"
              style={{ backgroundColor: resultColor(lastMatch.result) }}
            >
              {resultLabelPt(lastMatch.result)}
            </span>
            <span className="text-zinc-400">{venue}</span>
            {eloDeltaLabel && (
              <span className="font-mono text-zinc-300">· {eloDeltaLabel}</span>
            )}
          </div>
        </article>

        {/* 2. Momento nos últimos jogos */}
        <article className="rounded-xl border border-white/10 bg-zinc-900/50 p-4">
          <p className="text-xs text-zinc-400">
            Momento (últimos {recentForm.rounds.length} jogos)
          </p>
          <div className="mt-2 flex items-center gap-1.5">
            {recentForm.rounds.map((r) => (
              <span
                key={r.round}
                title={`R${r.round}: ${r.scoreFor}×${r.scoreAgainst} vs ${r.opponent} (${r.homeAway === "H" ? "C" : "F"})`}
                className="flex h-7 w-7 items-center justify-center rounded-md font-mono text-xs font-bold text-zinc-950"
                style={{ backgroundColor: resultColor(r.result) }}
              >
                {resultLabelPt(r.result)}
              </span>
            ))}
          </div>
          <p className="mt-2 font-mono text-xs text-zinc-400">
            {recentForm.points}/{recentForm.maxPoints} pts ({recentForm.percentage}%)
          </p>
        </article>

        {/* 3. Comparação na mesma altura */}
        <article className="rounded-xl border border-white/10 bg-zinc-900/50 p-4">
          <p className="text-xs text-zinc-400">
            Na altura da Rodada {xray.currentRound}
          </p>
          <p className="mt-1.5 font-mono text-xl font-bold text-white">
            {rankAtRound.rank}º{" "}
            <span className="text-sm font-normal text-zinc-400">
              de {rankAtRound.totalCompared} campanhas
            </span>
          </p>
          <p className="mt-1.5 text-xs text-zinc-400">
            {rankAtRound.prevYear != null && rankAtRound.deltaVsPrev != null ? (
              <>
                Vs. {rankAtRound.prevYear}:{" "}
                <span
                  className={
                    rankAtRound.deltaVsPrev > 0
                      ? "font-mono text-[#7ec8f5]"
                      : rankAtRound.deltaVsPrev < 0
                        ? "font-mono text-zinc-300"
                        : "font-mono text-zinc-400"
                  }
                >
                  {rankAtRound.deltaVsPrev >= 0 ? "+" : ""}
                  {rankAtRound.deltaVsPrev} pts
                </span>
                {" · "}
              </>
            ) : null}
            Topo: {rankAtRound.bestYear} ({rankAtRound.bestPoints} pts)
          </p>
        </article>

        {/* 4. Projeção 38 rodadas */}
        <article className="rounded-xl border border-white/10 bg-zinc-900/50 p-4">
          <p className="text-xs text-zinc-400">Projeção (ritmo em 38 rodadas)</p>
          <p className="mt-1.5 font-mono text-xl font-bold text-white">
            ~{projectedPoints38}{" "}
            <span className="text-sm font-normal text-zinc-400">pts</span>
          </p>
          <p className="mt-1.5 text-xs text-zinc-400">
            {distanceTo45 > 0
              ? `Faltam ${distanceTo45} pts para a marca de 45 pts`
              : `Meta de 45 pts superada (+${Math.abs(distanceTo45)} pts)`}
          </p>
        </article>
      </div>
    </section>
  );
}
