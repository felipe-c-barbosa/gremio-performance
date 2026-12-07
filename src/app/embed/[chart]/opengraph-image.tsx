import { loadSeasonsServer } from "@/lib/loadSeasons.server";
import {
  buildCampaignXRay,
  buildHomeAwayStats,
  buildRollingFormRows,
  CURRENT_SEASON_YEAR,
  FIRST_COMPARISON_YEAR,
  LAST_COMPARISON_YEAR,
  YEAR_LINE_COLORS,
} from "@/lib/data";
import {
  CHART_SLUGS,
  getChartDefinition,
  type ChartSlug,
} from "@/lib/charts.config";
import { getSiteUrl } from "@/lib/site";
import {
  OG_CONTENT_TYPE,
  OG_SIZE,
  renderOgImage,
} from "@/lib/og/renderOgImage";
import type { OgMetric, OgSparklineSeries } from "@/lib/og/OgCardTemplate";
import type { SeasonData } from "@/lib/types";

export const dynamic = "force-static";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return CHART_SLUGS.map((chart) => ({ chart }));
}

function displayHost(): string {
  try {
    const url = new URL(getSiteUrl());
    if (url.hostname === "localhost") return "Grêmio no Brasileirão";
    return url.host;
  } catch {
    return "Grêmio no Brasileirão";
  }
}

function buildChartMetricsAndSparkline(
  slug: ChartSlug,
  seasons: SeasonData[]
): { metrics: OgMetric[]; sparkline: OgSparklineSeries[] } {
  const xray = buildCampaignXRay(seasons, CURRENT_SEASON_YEAR);
  const completed = seasons
    .filter((s) => s.rounds.length > 0)
    .sort((a, b) => b.year - a.year);
  const latest = completed[0];

  const defaultSparkline: OgSparklineSeries[] = [];
  for (const s of [...seasons].sort((a, b) => a.year - b.year)) {
    if (s.rounds.length < 2) continue;
    const isCurrent = s.year === CURRENT_SEASON_YEAR;
    const isHighlight = s.year === 2023 || s.year === 2026;
    defaultSparkline.push({
      points: s.rounds.map((r) => r.accumulatedPoints),
      color: isCurrent
        ? "#38bdf8"
        : YEAR_LINE_COLORS[s.year as keyof typeof YEAR_LINE_COLORS] ?? "#71717a",
      strokeWidth: isCurrent ? 3.5 : isHighlight ? 2.2 : 1.4,
      opacity: isCurrent ? 1 : isHighlight ? 0.9 : 0.45,
    });
  }

  if (slug === "elo") {
    const withElo = completed.filter((s) => s.summary.finalElo != null);
    const highest = [...withElo].sort(
      (a, b) => (b.summary.finalElo ?? 0) - (a.summary.finalElo ?? 0)
    )[0];
    const metrics: OgMetric[] = [
      ...(latest?.summary.finalElo != null
        ? [
            {
              label: `Elo final (${latest.year})`,
              value: latest.summary.finalElo.toFixed(1),
              sublabel: `média ${latest.summary.averageElo?.toFixed(1) ?? "—"}`,
              accent: true,
            },
          ]
        : []),
      ...(highest?.summary.finalElo != null
        ? [
            {
              label: `Pico final (${highest.year})`,
              value: highest.summary.finalElo.toFixed(1),
              sublabel: `${highest.summary.points} pts · ${highest.summary.finalPosition ?? "—"}º`,
            },
          ]
        : []),
      {
        label: "Metodologia",
        value: "K=20",
        sublabel: "Base 1000 · warm-up desde 2018",
      },
    ];
    return { metrics, sparkline: defaultSparkline };
  }

  if (slug === "casa-fora") {
    const splits = buildHomeAwayStats(seasons, null).filter(
      (r) => r.home.played > 0 || r.away.played > 0
    );
    const latestSplit = splits[0];
    const bestHome = [...splits].sort(
      (a, b) => b.home.pointsPct - a.home.pointsPct
    )[0];
    const metrics: OgMetric[] = [
      ...(latestSplit
        ? [
            {
              label: `Casa (${latestSplit.year})`,
              value: `${latestSplit.home.pointsPct}%`,
              sublabel: `${latestSplit.home.wins}V ${latestSplit.home.draws}E ${latestSplit.home.losses}D · SG ${latestSplit.home.goalDifference >= 0 ? "+" : ""}${latestSplit.home.goalDifference}`,
              accent: true,
            },
            {
              label: `Fora (${latestSplit.year})`,
              value: `${latestSplit.away.pointsPct}%`,
              sublabel: `${latestSplit.away.wins}V ${latestSplit.away.draws}E ${latestSplit.away.losses}D · SG ${latestSplit.away.goalDifference >= 0 ? "+" : ""}${latestSplit.away.goalDifference}`,
            },
          ]
        : []),
      ...(bestHome
        ? [
            {
              label: `Melhor Arena (${bestHome.year})`,
              value: `${bestHome.home.pointsPct}%`,
              sublabel: `${bestHome.home.points} pts em ${bestHome.home.played} jogos`,
            },
          ]
        : []),
    ];
    return { metrics, sparkline: [] };
  }

  if (slug === "momento") {
    const formRows = buildRollingFormRows(seasons, 5);
    let bestVal = 0;
    let bestYear = 2023;
    for (const row of formRows) {
      for (const s of completed) {
        const key = `y${s.year}` as keyof typeof row;
        const v = row[key];
        if (typeof v === "number" && v > bestVal) {
          bestVal = v;
          bestYear = s.year;
        }
      }
    }
    const latestLast5 = latest
      ? latest.rounds.slice(-5).reduce((sum, r) => sum + r.pointsGained, 0)
      : null;

    const metrics: OgMetric[] = [
      ...(latest && latestLast5 != null
        ? [
            {
              label: `Reta final (${latest.year})`,
              value: `${latestLast5}/15 pts`,
              sublabel: `${Math.round((latestLast5 / 15) * 100)}% nos últimos 5 jogos`,
              accent: true,
            },
          ]
        : []),
      {
        label: `Melhor sequência (${bestYear})`,
        value: `${bestVal}/15 pts`,
        sublabel: `${Math.round((bestVal / 15) * 100)}% em 5 rodadas`,
      },
      {
        label: "Referência",
        value: "7,5 pts",
        sublabel: "Marca de 50% (recent form)",
      },
    ];
    return { metrics, sparkline: defaultSparkline };
  }

  // Padrão para pontos, posicao, vs-media, resultados
  const metrics: OgMetric[] = [];
  if (xray.mode === "pre-season") {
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
            ? `${xray.bestHistorical.position}º lugar`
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
            ? `média ${xray.historicalAvgPoints.toFixed(1)} pts`
            : undefined,
      });
    }
  } else {
    metrics.push(
      {
        label: `Campanha ${CURRENT_SEASON_YEAR}`,
        value: `${xray.points} pts`,
        sublabel: `${xray.position != null ? `${xray.position}º lugar · ` : ""}R${xray.currentRound}`,
        accent: true,
      },
      {
        label: "Aproveitamento",
        value: `${xray.pointsPercentage}%`,
        sublabel: `Projeção ~${xray.projectedPoints38} pts`,
      },
      {
        label: `Na Rodada ${xray.currentRound}`,
        value: `${xray.rankAtRound.rank}º / ${xray.rankAtRound.totalCompared}`,
        sublabel: `Topo: ${xray.rankAtRound.bestYear} (${xray.rankAtRound.bestPoints} pts)`,
      }
    );
  }

  return { metrics, sparkline: defaultSparkline };
}

export default async function Image({
  params,
}: {
  params: Promise<{ chart: string }>;
}) {
  const { chart } = await params;
  const def = getChartDefinition(chart) ?? getChartDefinition("pontos")!;
  const seasons = loadSeasonsServer();
  const { metrics, sparkline } = buildChartMetricsAndSparkline(
    def.slug,
    seasons
  );

  return renderOgImage({
    eyebrow: "Gráfico interativo · Brasileirão Série A",
    badge: def.shortTitle,
    title: def.title,
    subtitle: def.description,
    metrics,
    sparkline,
    footerLeft: `${displayHost()}/embed/${def.slug}`,
    footerRight: `${FIRST_COMPARISON_YEAR}–${LAST_COMPARISON_YEAR}`,
  });
}
