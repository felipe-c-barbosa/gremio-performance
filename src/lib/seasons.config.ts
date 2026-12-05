/**
 * Configuração central de temporadas do dashboard Grêmio no Brasileirão.
 * Para virar o ano, atualize `CURRENT_SEASON_YEAR` e mova o ano anterior para `HISTORICAL_YEARS`.
 */

export const CURRENT_SEASON_YEAR = 2027 as const;

export const HISTORICAL_YEARS = [
  2026, 2025, 2024, 2023, 2021, 2020,
] as const;

export const EXCLUDED_YEARS = [
  { year: 2022, reason: "Série B" },
] as const;

/** Ordem de exibição: temporada atual primeiro, seguida do histórico mais recente. */
export const COMPARISON_YEARS = [
  CURRENT_SEASON_YEAR,
  ...HISTORICAL_YEARS,
] as const;

export type ComparisonYear = (typeof COMPARISON_YEARS)[number];

export const FIRST_COMPARISON_YEAR = Math.min(...COMPARISON_YEARS);
export const LAST_COMPARISON_YEAR = Math.max(...COMPARISON_YEARS);

/**
 * Paleta minimalista alinhada às cores do Grêmio (azul celeste, branco e escalas frias de preto/cinza).
 * No hover/foco, qualquer temporada histórica ganha destaque nítido.
 */
export const YEAR_LINE_COLORS: Record<ComparisonYear, string> = {
  2027: "#0E72BC", // Azul Grêmio (temporada atual)
  2026: "#E4E4E7", // Branco tricolor (última temporada concluída)
  2025: "#94A3B8", // Slate claro
  2024: "#A1A1AA", // Zinc prata
  2023: "#7EC8F5", // Celeste suave (campanha vice-campeã)
  2021: "#64748B", // Slate médio (rebaixamento, linha tracejada sutil)
  2020: "#52525B", // Zinc escuro
};

/** Temporadas marcadas com traço sutil para facilitar a leitura sem adicionar cores fora da paleta. */
export const YEAR_DASH_PATTERNS: Partial<Record<ComparisonYear, string>> = {
  2021: "5 4",
};

export type ComparisonPreset = {
  id: string;
  label: string;
  years: readonly ComparisonYear[];
};

export const COMPARISON_PRESETS: readonly ComparisonPreset[] = [
  {
    id: "all",
    label: "Todas",
    years: COMPARISON_YEARS,
  },
  {
    id: "vs-last",
    label: `${CURRENT_SEASON_YEAR} vs. ${HISTORICAL_YEARS[0]}`,
    years: [CURRENT_SEASON_YEAR, HISTORICAL_YEARS[0]],
  },
  {
    id: "vs-extremes",
    label: "vs. Extremos (2023 & 2021)",
    years: [CURRENT_SEASON_YEAR, 2023, 2021],
  },
  {
    id: "recent-3",
    label: "Últimos 3 anos",
    years: [CURRENT_SEASON_YEAR, 2026, 2025],
  },
];

export function isCurrentSeasonYear(year: number): boolean {
  return year === CURRENT_SEASON_YEAR;
}

export function formatHistoricalYearsList(): string {
  const asc = [...HISTORICAL_YEARS].sort((a, b) => a - b);
  if (asc.length <= 1) return asc.join("");
  return `${asc.slice(0, -1).join(", ")} e ${asc.at(-1)}`;
}
