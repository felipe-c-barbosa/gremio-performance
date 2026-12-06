import { loadSeasonsServer } from "@/lib/loadSeasons.server";
import {
  buildCampaignXRay,
  CURRENT_SEASON_YEAR,
  FIRST_COMPARISON_YEAR,
  LAST_COMPARISON_YEAR,
  YEAR_LINE_COLORS,
  formatHistoricalYearsList,
} from "@/lib/data";
import { getSiteUrl } from "@/lib/site";
import {
  OG_CONTENT_TYPE,
  OG_SIZE,
  renderOgImage,
} from "@/lib/og/renderOgImage";
import type { OgMetric, OgSparklineSeries } from "@/lib/og/OgCardTemplate";

export const dynamic = "force-static";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = `Grêmio no Brasileirão — Comparativo ${FIRST_COMPARISON_YEAR}–${LAST_COMPARISON_YEAR}`;

function displayHost(): string {
  try {
    const url = new URL(getSiteUrl());
    if (url.hostname === "localhost") return "Grêmio no Brasileirão";
    return url.host;
  } catch {
    return "Grêmio no Brasileirão";
  }
}

export default function Image() {
  const seasons = loadSeasonsServer();
  const xray = buildCampaignXRay(seasons, CURRENT_SEASON_YEAR);

  // Curvas históricas + atual para o mini-gráfico SVG
  const sparkline: OgSparklineSeries[] = [];
  for (const s of [...seasons].sort((a, b) => a.year - b.year)) {
    if (s.rounds.length < 2) continue;
    const isCurrent = s.year === CURRENT_SEASON_YEAR;
    const isHighlight = s.year === 2023 || s.year === 2026;
    sparkline.push({
      points: s.rounds.map((r) => r.accumulatedPoints),
      color: isCurrent
        ? "#38bdf8"
        : YEAR_LINE_COLORS[s.year as keyof typeof YEAR_LINE_COLORS] ?? "#71717a",
      strokeWidth: isCurrent ? 3.5 : isHighlight ? 2.2 : 1.4,
      opacity: isCurrent ? 1 : isHighlight ? 0.9 : 0.45,
    });
  }

  if (xray.mode === "pre-season") {
    const metrics: OgMetric[] = [];
    if (xray.lastCompleted) {
      metrics.push({
        label: `Última (${xray.lastCompleted.year})`,
        value: `${xray.lastCompleted.points} pts`,
        sublabel:
          xray.lastCompleted.position != null
            ? `${xray.lastCompleted.position}º lugar · ${xray.lastCompleted.wins}V ${xray.lastCompleted.draws}E ${xray.lastCompleted.losses}D`
            : undefined,
      });
    }
    if (xray.bestHistorical) {
      metrics.push({
        label: `Melhor (${xray.bestHistorical.year})`,
        value: `${xray.bestHistorical.points} pts`,
        sublabel:
          xray.bestHistorical.position != null
            ? `${xray.bestHistorical.position}º lugar · Vice-campeão`
            : undefined,
        accent: true,
      });
    }
    if (xray.historicalMedianPoints != null) {
      const med = Number.isInteger(xray.historicalMedianPoints)
        ? xray.historicalMedianPoints
        : xray.historicalMedianPoints.toFixed(1);
      metrics.push({
        label: "Mediana histórica",
        value: `${med} pts`,
        sublabel:
          xray.historicalAvgPoints != null
            ? `média ${xray.historicalAvgPoints.toFixed(1)} pts / temp`
            : undefined,
      });
    }

    return renderOgImage({
      eyebrow: "Brasileirão Série A",
      badge: `Pré-temporada ${CURRENT_SEASON_YEAR}`,
      title: `Grêmio: ${CURRENT_SEASON_YEAR} vs temporadas anteriores`,
      subtitle: `Pontos, tabela, Elo, mando de campo e momento comparando ${CURRENT_SEASON_YEAR} com ${formatHistoricalYearsList()}.`,
      metrics,
      sparkline,
      footerLeft: displayHost(),
      footerRight: `${FIRST_COMPARISON_YEAR}–${LAST_COMPARISON_YEAR}`,
    });
  }

  const metrics: OgMetric[] = [
    {
      label: `Campanha ${CURRENT_SEASON_YEAR}`,
      value: `${xray.points} pts`,
      sublabel: `${xray.position != null ? `${xray.position}º lugar · ` : ""}${xray.pointsPercentage}% aproveitamento`,
      accent: true,
    },
    {
      label: `Na Rodada ${xray.currentRound}`,
      value: `${xray.rankAtRound.rank}º / ${xray.rankAtRound.totalCompared}`,
      sublabel:
        xray.rankAtRound.prevYear != null && xray.rankAtRound.deltaVsPrev != null
          ? `vs. ${xray.rankAtRound.prevYear}: ${xray.rankAtRound.deltaVsPrev >= 0 ? "+" : ""}${xray.rankAtRound.deltaVsPrev} pts`
          : `Topo: ${xray.rankAtRound.bestYear} (${xray.rankAtRound.bestPoints} pts)`,
    },
    {
      label: "Projeção 38 rodadas",
      value: `~${xray.projectedPoints38} pts`,
      sublabel:
        xray.lastMatch.elo != null
          ? `Elo ${xray.lastMatch.elo.toFixed(1)} · Últimos 5: ${xray.recentForm.points}/15`
          : `Últimos 5 jogos: ${xray.recentForm.points}/15 pts`,
    },
  ];

  return renderOgImage({
    eyebrow: "Brasileirão Série A",
    badge: `Rodada ${xray.currentRound} · ${CURRENT_SEASON_YEAR}`,
    title: `Grêmio: ${CURRENT_SEASON_YEAR} vs temporadas anteriores`,
    subtitle: `Último jogo: Grêmio ${xray.lastMatch.scoreFor}×${xray.lastMatch.scoreAgainst} ${xray.lastMatch.opponent} (${xray.lastMatch.homeAway === "H" ? "Casa" : "Fora"}).`,
    metrics,
    sparkline,
    footerLeft: displayHost(),
    footerRight: `${FIRST_COMPARISON_YEAR}–${LAST_COMPARISON_YEAR}`,
  });
}
