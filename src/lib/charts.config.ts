import {
  COMPARISON_YEARS,
  type ComparisonYear,
  type RoundRange,
} from "./data";

export type ViewMode = "through-current" | "first-half" | "second-half" | "full";

export const CHART_SLUGS = [
  "pontos",
  "posicao",
  "vs-media",
  "elo",
  "casa-fora",
  "momento",
  "resultados",
] as const;

export type ChartSlug = (typeof CHART_SLUGS)[number];

export type ChartDefinition = {
  slug: ChartSlug;
  title: string;
  shortTitle: string;
  description: string;
  defaultIframeHeight: number;
};

export const CHART_DEFINITIONS: readonly ChartDefinition[] = [
  {
    slug: "pontos",
    title: "Pontos acumulados por rodada",
    shortTitle: "Pontos acumulados",
    description:
      "Evolução dos pontos acumulados do Grêmio no Brasileirão Série A comparada às temporadas anteriores.",
    defaultIframeHeight: 500,
  },
  {
    slug: "posicao",
    title: "Posição na tabela por rodada",
    shortTitle: "Posição na tabela",
    description:
      "Posição rodada a rodada do Grêmio na Série A com faixas de G4/G6 (Libertadores) e Z4 (rebaixamento).",
    defaultIframeHeight: 500,
  },
  {
    slug: "vs-media",
    title: "Desempenho vs. média da Série A",
    shortTitle: "Vs. média da Série A",
    description:
      "Diferença de pontos acumulados do Grêmio em relação à média dos outros 19 clubes em cada rodada.",
    defaultIframeHeight: 500,
  },
  {
    slug: "elo",
    title: "Elo do clube por rodada",
    shortTitle: "Elo por rodada",
    description:
      "Evolução do rating Elo do Grêmio na Série A (K=20, base 1000, warm-up desde 2018).",
    defaultIframeHeight: 500,
  },
  {
    slug: "casa-fora",
    title: "Casa vs. Fora (Aproveitamento)",
    shortTitle: "Casa vs. Fora",
    description:
      "Comparativo de aproveitamento percentual do Grêmio como mandante (Arena) e visitante por temporada.",
    defaultIframeHeight: 460,
  },
  {
    slug: "momento",
    title: "Momento no campeonato (últimos 5 jogos)",
    shortTitle: "Momento (5 jogos)",
    description:
      "Soma de pontos conquistados pelo Grêmio nos últimos 5 jogos disputados (recent form, escala 0 a 15 pts).",
    defaultIframeHeight: 480,
  },
  {
    slug: "resultados",
    title: "Resultado em cada rodada (V / E / D)",
    shortTitle: "Resultados por rodada",
    description:
      "Sequência de vitórias, empates e derrotas do Grêmio rodada a rodada com placares e mando de campo.",
    defaultIframeHeight: 520,
  },
] as const;

const BY_SLUG = new Map<string, ChartDefinition>(
  CHART_DEFINITIONS.map((c) => [c.slug, c])
);

export function getChartDefinition(slug: string): ChartDefinition | null {
  return BY_SLUG.get(slug) ?? null;
}

export type EmbedQueryState = {
  viewMode: ViewMode;
  zoomXAxis: boolean;
  hiddenYears: Set<number>;
};

const VALID_VIEW_MODES = new Set<ViewMode>([
  "through-current",
  "first-half",
  "second-half",
  "full",
]);

const VALID_YEAR_SET = new Set<number>(COMPARISON_YEARS);

/**
 * Monta o caminho relativo `/embed/{slug}` com query params mínimos
 * que preservam exatamente o recorte, zoom e temporadas visíveis.
 */
export function buildEmbedPath(
  slug: ChartSlug,
  state: EmbedQueryState
): string {
  const params = new URLSearchParams();

  if (state.viewMode !== "full") {
    params.set("recorte", state.viewMode);
    if (!state.zoomXAxis) {
      params.set("zoom", "0");
    }
  }

  const visibleYears = COMPARISON_YEARS.filter(
    (y) => !state.hiddenYears.has(y)
  );
  if (visibleYears.length > 0 && visibleYears.length < COMPARISON_YEARS.length) {
    params.set("anos", visibleYears.join(","));
  }

  const qs = params.toString();
  return qs ? `/embed/${slug}?${qs}` : `/embed/${slug}`;
}

/**
 * Lê query params de `/embed/{slug}` com fallback seguro para valores inválidos.
 */
export function parseEmbedSearchParams(
  params: Pick<URLSearchParams, "get">,
  hasActiveProgress: boolean
): EmbedQueryState {
  const rawMode = params.get("recorte") as ViewMode | null;
  let viewMode: ViewMode = hasActiveProgress ? "through-current" : "full";
  if (rawMode && VALID_VIEW_MODES.has(rawMode)) {
    if (rawMode === "through-current" && !hasActiveProgress) {
      viewMode = "full";
    } else {
      viewMode = rawMode;
    }
  }

  const rawZoom = params.get("zoom");
  let zoomXAxis = viewMode !== "full";
  if (rawZoom === "0" || rawZoom === "false") zoomXAxis = false;
  else if (rawZoom === "1" || rawZoom === "true") zoomXAxis = true;

  const hiddenYears = new Set<number>();
  const rawYears = params.get("anos");
  if (rawYears) {
    const parsedVisible = new Set<number>(
      rawYears
        .split(",")
        .map((s) => Number(s.trim()))
        .filter((n) => VALID_YEAR_SET.has(n))
    );
    if (parsedVisible.size > 0) {
      for (const y of COMPARISON_YEARS) {
        if (!parsedVisible.has(y)) hiddenYears.add(y);
      }
    }
  }

  return { viewMode, zoomXAxis, hiddenYears };
}

export function resolveRangesFromViewMode(
  viewMode: ViewMode,
  zoomXAxis: boolean,
  currentRound: number
): { compareRange: RoundRange | null; chartRange: RoundRange } {
  const hasActiveProgress = currentRound > 0 && currentRound < 38;
  let compareRange: RoundRange | null = null;
  if (viewMode === "through-current" && hasActiveProgress) {
    compareRange = { start: 1, end: currentRound };
  } else if (viewMode === "first-half") {
    compareRange = { start: 1, end: 19 };
  } else if (viewMode === "second-half") {
    compareRange = { start: 20, end: 38 };
  }

  let chartRange: RoundRange = { start: 1, end: 38 };
  if (zoomXAxis && compareRange != null) {
    chartRange =
      compareRange.start === 1
        ? { start: 1, end: Math.max(compareRange.end, 6) }
        : compareRange;
  }

  return { compareRange, chartRange };
}

export function buildIframeSnippet(
  absoluteUrl: string,
  chart: ChartDefinition,
  height: number = chart.defaultIframeHeight
): string {
  const safeTitle = `Grêmio no Brasileirão — ${chart.title}`.replace(/"/g, "&quot;");
  return `<iframe src="${absoluteUrl}" title="${safeTitle}" width="100%" height="${height}" loading="lazy" style="border: 1px solid #27272a; border-radius: 16px; background: #09090b;" frameborder="0"></iframe>`;
}

export function visibleYearsList(hiddenYears: Set<number>): ComparisonYear[] {
  return COMPARISON_YEARS.filter((y) => !hiddenYears.has(y));
}
