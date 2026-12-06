import type { RoundEntry, SeasonData } from "./types";
import {
  COMPARISON_YEARS,
  CURRENT_SEASON_YEAR,
  HISTORICAL_YEARS,
  YEAR_DASH_PATTERNS,
  YEAR_LINE_COLORS,
  COMPARISON_PRESETS,
  EXCLUDED_YEARS,
  FIRST_COMPARISON_YEAR,
  LAST_COMPARISON_YEAR,
  formatHistoricalYearsList,
  isCurrentSeasonYear,
  type ComparisonPreset,
  type ComparisonYear,
} from "./seasons.config";

export {
  COMPARISON_YEARS,
  CURRENT_SEASON_YEAR,
  HISTORICAL_YEARS,
  YEAR_LINE_COLORS,
  YEAR_DASH_PATTERNS,
  COMPARISON_PRESETS,
  EXCLUDED_YEARS,
  FIRST_COMPARISON_YEAR,
  LAST_COMPARISON_YEAR,
  formatHistoricalYearsList,
  isCurrentSeasonYear,
};
export type { ComparisonPreset, ComparisonYear };

/** Ponto de partida do método (Yuri Malheiros). */
export const ELO_BASELINE = 1000;

export function formatDateTimePt(iso?: string): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "America/Sao_Paulo",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatDateShortPt(isoDate?: string): string {
  if (!isoDate) return "—";
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return isoDate;
  return `${m[3]}/${m[2]}`;
}

export function latestRoundAcross(seasons: SeasonData[]): number {
  return Math.max(
    0,
    ...seasons.flatMap((s) => s.rounds.map((r) => r.round)),
    ...seasons.map((s) => s.summary.played)
  );
}

export function latestRoundOfSeason(season: SeasonData | undefined): number {
  if (!season || season.rounds.length === 0) return 0;
  return Math.max(...season.rounds.map((r) => r.round));
}

export function roundEntryAt(
  season: SeasonData | undefined,
  round: number
): RoundEntry | null {
  return season?.rounds.find((r) => r.round === round) ?? null;
}

/**
 * Ordena partidas em ordem cronológica real (data ISO, com número da rodada como desempate),
 * espelhando a ordem usada pelo motor de Elo (`buildGremioEloByRound`).
 */
export function sortRoundsChronologically(
  rounds: readonly RoundEntry[]
): RoundEntry[] {
  return [...rounds].sort((a, b) => {
    const d = a.date.localeCompare(b.date);
    if (d !== 0) return d;
    return a.round - b.round;
  });
}

export function eloDeltaAtRound(
  season: SeasonData | undefined,
  round: number
): number | null {
  if (!season) return null;
  const chrono = sortRoundsChronologically(season.rounds);
  const idx = chrono.findIndex((r) => r.round === round);
  if (idx < 0) return null;
  const cur = chrono[idx]!;
  if (typeof cur.elo !== "number") return null;
  for (let i = idx - 1; i >= 0; i--) {
    const prev = chrono[i]!;
    if (typeof prev.elo === "number") {
      return Math.round((cur.elo - prev.elo) * 100) / 100;
    }
  }
  return null;
}

export type RoundRange = {
  start: number;
  end: number;
};

export function formatRoundRangeLabel(range: RoundRange | null): string {
  if (!range) return "Temporada completa (1–38)";
  if (range.start === 1 && range.end === 19) return "1º Turno (R1–R19)";
  if (range.start === 20 && range.end === 38) return "2º Turno (R20–R38)";
  if (range.start === 1) return `Recorte até a Rodada ${range.end}`;
  return `Recorte R${range.start}–R${range.end}`;
}

export type RoundSeriesRow = {
  round: number;
} & Partial<Record<`y${ComparisonYear}`, number | null>>;

export type AccumulatedRow = RoundSeriesRow;
export type PositionRow = RoundSeriesRow;
export type EloRow = RoundSeriesRow;
export type RelativeToMeanRow = RoundSeriesRow;
export type RollingFormRow = RoundSeriesRow;

export function buildAccumulatedRows(
  seasons: SeasonData[],
  range?: RoundRange | null
): AccumulatedRow[] {
  const byYear = new Map<number, SeasonData>(seasons.map((s) => [s.year, s]));
  const start = range?.start ?? 1;
  const end = range?.end ?? 38;
  const resetFromStart = start > 1;

  const runningByYear = new Map<number, number>();
  const rows: AccumulatedRow[] = [];

  for (let round = start; round <= end; round++) {
    const row: AccumulatedRow = { round };
    for (const y of COMPARISON_YEARS) {
      const entry = byYear.get(y)?.rounds.find((r) => r.round === round);
      if (!entry) {
        row[`y${y}` as const] = null;
      } else if (resetFromStart) {
        const next = (runningByYear.get(y) ?? 0) + entry.pointsGained;
        runningByYear.set(y, next);
        row[`y${y}` as const] = next;
      } else {
        row[`y${y}` as const] = entry.accumulatedPoints;
      }
    }
    rows.push(row);
  }
  return rows;
}

export function buildPositionRows(seasons: SeasonData[]): PositionRow[] {
  const byYear = new Map<number, SeasonData>(seasons.map((s) => [s.year, s]));
  const rows: PositionRow[] = [];
  for (let round = 1; round <= 38; round++) {
    const row: PositionRow = { round };
    for (const y of COMPARISON_YEARS) {
      const entry = byYear.get(y)?.rounds.find((r) => r.round === round);
      row[`y${y}` as const] = entry ? entry.tablePosition : null;
    }
    rows.push(row);
  }
  return rows;
}

export function resultColor(result: "W" | "D" | "L"): string {
  switch (result) {
    case "W":
      return "#22c55e";
    case "D":
      return "#eab308";
    case "L":
      return "#ef4444";
  }
}

export function resultLabelPt(result: "W" | "D" | "L"): string {
  switch (result) {
    case "W":
      return "V";
    case "D":
      return "E";
    case "L":
      return "D";
  }
}

/** Elo do Grêmio após cada rodada (null se ainda sem dado). */
export function buildEloRows(seasons: SeasonData[]): EloRow[] {
  const byYear = new Map<number, SeasonData>(seasons.map((s) => [s.year, s]));
  const rows: EloRow[] = [];
  for (let round = 1; round <= 38; round++) {
    const row: EloRow = { round };
    for (const y of COMPARISON_YEARS) {
      const entry = byYear.get(y)?.rounds.find((r) => r.round === round);
      row[`y${y}` as const] =
        entry && typeof entry.elo === "number" ? entry.elo : null;
    }
    rows.push(row);
  }
  return rows;
}

export function eloAtRound(
  season: SeasonData | undefined,
  round: number
): number | null {
  const e = season?.rounds.find((r) => r.round === round);
  if (!e || typeof e.elo !== "number") return null;
  return e.elo;
}

/** Pontos acumulados do Grêmio menos média dos outros 19 após cada rodada. */
export function buildRelativeToMeanRows(
  seasons: SeasonData[]
): RelativeToMeanRow[] {
  const byYear = new Map<number, SeasonData>(seasons.map((s) => [s.year, s]));
  const rows: RelativeToMeanRow[] = [];
  for (let round = 1; round <= 38; round++) {
    const row: RelativeToMeanRow = { round };
    for (const y of COMPARISON_YEARS) {
      const entry = byYear.get(y)?.rounds.find((r) => r.round === round);
      if (
        entry &&
        typeof entry.leagueAveragePoints === "number" &&
        entry.leagueAveragePoints > 0
      ) {
        row[`y${y}` as const] =
          Math.round((entry.accumulatedPoints - entry.leagueAveragePoints) * 100) / 100;
      } else {
        row[`y${y}` as const] = null;
      }
    }
    rows.push(row);
  }
  return rows;
}

export type LeagueContext = {
  gremio: number;
  leagueAvg: number;
  diffPts: number;
  diffPct: number;
};

export function leagueContextAtRound(
  season: SeasonData | undefined,
  round: number
): LeagueContext | null {
  const e = season?.rounds.find((r) => r.round === round);
  if (
    !e ||
    typeof e.leagueAveragePoints !== "number" ||
    e.leagueAveragePoints <= 0
  ) {
    return null;
  }
  const gremio = e.accumulatedPoints;
  const leagueAvg = e.leagueAveragePoints;
  const diffPts = gremio - leagueAvg;
  const diffPct = (diffPts / leagueAvg) * 100;
  return { gremio, leagueAvg, diffPts, diffPct };
}

export type SeasonSnapshot = {
  year: number;
  isSliced: boolean;
  roundRange: RoundRange | null;
  throughRound: number | null;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  pointsPercentage: number;
  position: number | null;
  isFinalPosition: boolean;
  elo: number | null;
  averageElo: number | null;
  eloCovered: number;
  vsLeague: LeagueContext | null;
};

/**
 * Gera um resumo da temporada recortado por intervalo de rodadas (ex.: 1–19, 20–38, 1–N) ou completo.
 */
export function sliceSeasonByRange(
  season: SeasonData,
  range: RoundRange | null
): SeasonSnapshot {
  if (range == null) {
    const { summary } = season;
    let lastLeague: LeagueContext | null = null;
    for (const r of season.rounds) {
      const ctx = leagueContextAtRound(season, r.round);
      if (ctx) lastLeague = ctx;
    }
    const lastPos =
      summary.finalPosition ?? season.rounds.at(-1)?.tablePosition ?? null;
    return {
      year: season.year,
      isSliced: false,
      roundRange: null,
      throughRound: null,
      played: summary.played,
      wins: summary.wins,
      draws: summary.draws,
      losses: summary.losses,
      goalsFor: summary.goalsFor,
      goalsAgainst: summary.goalsAgainst,
      goalDifference: summary.goalsFor - summary.goalsAgainst,
      points: summary.points,
      pointsPercentage: summary.pointsPercentage,
      position: lastPos,
      isFinalPosition: summary.finalPosition != null,
      elo: summary.finalElo ?? null,
      averageElo: summary.averageElo ?? null,
      eloCovered: summary.eloCovered ?? 0,
      vsLeague: lastLeague,
    };
  }

  const rounds = season.rounds.filter(
    (r) => r.round >= range.start && r.round <= range.end
  );

  const played = rounds.length;
  const wins = rounds.filter((r) => r.result === "W").length;
  const draws = rounds.filter((r) => r.result === "D").length;
  const losses = rounds.filter((r) => r.result === "L").length;
  const goalsFor = rounds.reduce((s, r) => s + r.scoreFor, 0);
  const goalsAgainst = rounds.reduce((s, r) => s + r.scoreAgainst, 0);
  const points = rounds.reduce((s, r) => s + r.pointsGained, 0);
  const maxPts = played * 3;
  const pointsPercentage =
    maxPts > 0 ? Math.round((points / maxPts) * 1000) / 10 : 0;

  const lastEntry = rounds.at(-1);
  const position = lastEntry?.tablePosition ?? null;

  const withElo = rounds.filter(
    (r): r is RoundEntry & { elo: number } =>
      typeof r.elo === "number" && Number.isFinite(r.elo)
  );
  const eloCovered = withElo.length;
  const elo = withElo.at(-1)?.elo ?? null;
  const averageElo =
    eloCovered > 0
      ? Math.round(
          (withElo.reduce((s, r) => s + r.elo, 0) / eloCovered) * 100
        ) / 100
      : null;

  let lastLeague: LeagueContext | null = null;
  for (const r of rounds) {
    if (typeof r.leagueAveragePoints === "number" && r.leagueAveragePoints > 0) {
      const diffPts = r.accumulatedPoints - r.leagueAveragePoints;
      lastLeague = {
        gremio: r.accumulatedPoints,
        leagueAvg: r.leagueAveragePoints,
        diffPts,
        diffPct: (diffPts / r.leagueAveragePoints) * 100,
      };
    }
  }

  return {
    year: season.year,
    isSliced: true,
    roundRange: range,
    throughRound: range.end,
    played,
    wins,
    draws,
    losses,
    goalsFor,
    goalsAgainst,
    goalDifference: goalsFor - goalsAgainst,
    points,
    pointsPercentage,
    position,
    isFinalPosition: false,
    elo,
    averageElo,
    eloCovered,
    vsLeague: lastLeague,
  };
}

/**
 * Gera um resumo da temporada recortado até `maxRound` (quando definido) ou completo.
 * Permite comparar todas as temporadas na mesma altura do campeonato.
 */
export function sliceSeasonThroughRound(
  season: SeasonData,
  maxRound: number | null
): SeasonSnapshot {
  return sliceSeasonByRange(
    season,
    maxRound == null ? null : { start: 1, end: maxRound }
  );
}

export type PreSeasonXRay = {
  mode: "pre-season";
  currentYear: number;
  lastCompleted: SeasonSnapshot | null;
  bestHistorical: SeasonSnapshot | null;
  worstHistorical: SeasonSnapshot | null;
  historicalMedianPoints: number | null;
  historicalAvgPoints: number | null;
};

export type ActiveSeasonXRay = {
  mode: "active";
  currentYear: number;
  currentRound: number;
  played: number;
  points: number;
  position: number | null;
  pointsPercentage: number;
  lastMatch: RoundEntry & { eloDelta: number | null };
  recentForm: {
    rounds: RoundEntry[];
    points: number;
    maxPoints: number;
    percentage: number;
  };
  rankAtRound: {
    rank: number;
    totalCompared: number;
    bestYear: number;
    bestPoints: number;
    worstYear: number;
    worstPoints: number;
    prevYear: number | null;
    deltaVsPrev: number | null;
  };
  projectedPoints38: number;
  distanceTo45: number;
};

export type CampaignXRayData = PreSeasonXRay | ActiveSeasonXRay;

export function buildCampaignXRay(
  seasons: SeasonData[],
  currentYear: number = CURRENT_SEASON_YEAR
): CampaignXRayData {
  const byYear = new Map(seasons.map((s) => [s.year, s]));
  const current = byYear.get(currentYear);

  if (!current || current.rounds.length === 0) {
    const completed = seasons
      .filter((s) => s.year !== currentYear && s.rounds.length > 0)
      .map((s) => sliceSeasonThroughRound(s, null));
    const sortedByYear = [...completed].sort((a, b) => b.year - a.year);
    const sortedByPts = [...completed].sort((a, b) => b.points - a.points);
    const sortedPtsAsc = [...completed]
      .map((c) => c.points)
      .sort((a, b) => a - b);
    const mid = Math.floor(sortedPtsAsc.length / 2);
    const medianPts =
      sortedPtsAsc.length === 0
        ? null
        : sortedPtsAsc.length % 2 === 1
          ? sortedPtsAsc[mid]!
          : Math.round(((sortedPtsAsc[mid - 1]! + sortedPtsAsc[mid]!) / 2) * 10) /
            10;
    const avgPts =
      completed.length > 0
        ? Math.round(
            (completed.reduce((s, c) => s + c.points, 0) / completed.length) * 10
          ) / 10
        : null;

    return {
      mode: "pre-season",
      currentYear,
      lastCompleted: sortedByYear[0] ?? null,
      bestHistorical: sortedByPts[0] ?? null,
      worstHistorical: sortedByPts.at(-1) ?? null,
      historicalMedianPoints: medianPts,
      historicalAvgPoints: avgPts,
    };
  }

  const currentRound = latestRoundOfSeason(current);
  const currentSnap = sliceSeasonThroughRound(current, currentRound);
  const chrono = sortRoundsChronologically(current.rounds);
  const lastEntry = chrono.at(-1)!;
  const eloDelta = eloDeltaAtRound(current, lastEntry.round);

  const recentRounds = chrono.slice(-5);
  const recentPts = recentRounds.reduce((s, r) => s + r.pointsGained, 0);
  const recentMax = recentRounds.length * 3;
  const recentPct =
    recentMax > 0 ? Math.round((recentPts / recentMax) * 1000) / 10 : 0;

  const snapshots = seasons
    .filter((s) => s.rounds.length > 0)
    .map((s) => sliceSeasonThroughRound(s, currentRound))
    .filter((s) => s.played > 0);

  const ranked = [...snapshots].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return b.goalDifference - a.goalDifference;
  });

  const rankIndex = ranked.findIndex((s) => s.year === currentYear);
  const best = ranked[0]!;
  const worst = ranked.at(-1)!;

  const prevYearCandidate = HISTORICAL_YEARS.find((y) => y < currentYear) ?? null;
  const prevSnap = prevYearCandidate
    ? snapshots.find((s) => s.year === prevYearCandidate)
    : undefined;

  const projectedPoints38 =
    currentSnap.played > 0
      ? Math.round((currentSnap.points / currentSnap.played) * 38)
      : 0;

  return {
    mode: "active",
    currentYear,
    currentRound,
    played: currentSnap.played,
    points: currentSnap.points,
    position: currentSnap.position,
    pointsPercentage: currentSnap.pointsPercentage,
    lastMatch: { ...lastEntry, eloDelta },
    recentForm: {
      rounds: recentRounds,
      points: recentPts,
      maxPoints: recentMax,
      percentage: recentPct,
    },
    rankAtRound: {
      rank: rankIndex >= 0 ? rankIndex + 1 : snapshots.length,
      totalCompared: snapshots.length,
      bestYear: best.year,
      bestPoints: best.points,
      worstYear: worst.year,
      worstPoints: worst.points,
      prevYear: prevSnap?.year ?? null,
      deltaVsPrev: prevSnap ? currentSnap.points - prevSnap.points : null,
    },
    projectedPoints38,
    distanceTo45: 45 - currentSnap.points,
  };
}

export type SplitStats = {
  played: number;
  wins: number;
  draws: number;
  losses: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  pointsPct: number;
  pointsPerGame: number;
};

export type HomeAwaySeasonRow = {
  year: ComparisonYear;
  home: SplitStats;
  away: SplitStats;
  homePct: number | null;
  awayPct: number | null;
};

function computeSplit(rounds: RoundEntry[]): SplitStats {
  const played = rounds.length;
  const wins = rounds.filter((r) => r.result === "W").length;
  const draws = rounds.filter((r) => r.result === "D").length;
  const losses = rounds.filter((r) => r.result === "L").length;
  const points = rounds.reduce((s, r) => s + r.pointsGained, 0);
  const goalsFor = rounds.reduce((s, r) => s + r.scoreFor, 0);
  const goalsAgainst = rounds.reduce((s, r) => s + r.scoreAgainst, 0);
  const maxPts = played * 3;
  return {
    played,
    wins,
    draws,
    losses,
    points,
    goalsFor,
    goalsAgainst,
    goalDifference: goalsFor - goalsAgainst,
    pointsPct: maxPts > 0 ? Math.round((points / maxPts) * 1000) / 10 : 0,
    pointsPerGame: played > 0 ? Math.round((points / played) * 100) / 100 : 0,
  };
}

export function buildHomeAwayStats(
  seasons: SeasonData[],
  range: RoundRange | null
): HomeAwaySeasonRow[] {
  const byYear = new Map(seasons.map((s) => [s.year, s]));
  const rows: HomeAwaySeasonRow[] = [];

  for (const year of COMPARISON_YEARS) {
    const season = byYear.get(year);
    if (!season) continue;
    const sliced =
      range == null
        ? season.rounds
        : season.rounds.filter(
            (r) => r.round >= range.start && r.round <= range.end
          );
    const home = computeSplit(sliced.filter((r) => r.homeAway === "H"));
    const away = computeSplit(sliced.filter((r) => r.homeAway === "A"));
    rows.push({
      year,
      home,
      away,
      homePct: home.played > 0 ? home.pointsPct : null,
      awayPct: away.played > 0 ? away.pointsPct : null,
    });
  }
  return rows;
}

/**
 * Soma de pontos conquistados nos últimos `windowSize` jogos disputados até cada rodada (0..15 pts).
 */
export function buildRollingFormRows(
  seasons: SeasonData[],
  windowSize = 5
): RollingFormRow[] {
  const byYear = new Map<number, Map<number, number>>();
  for (const season of seasons) {
    const sorted = sortRoundsChronologically(season.rounds);
    const formMap = new Map<number, number>();
    for (let i = 0; i < sorted.length; i++) {
      if (i + 1 < windowSize) continue;
      let sum = 0;
      for (let j = i - windowSize + 1; j <= i; j++) {
        sum += sorted[j]!.pointsGained;
      }
      formMap.set(sorted[i]!.round, sum);
    }
    byYear.set(season.year, formMap);
  }

  const rows: RollingFormRow[] = [];
  for (let round = 1; round <= 38; round++) {
    const row: RollingFormRow = { round };
    for (const y of COMPARISON_YEARS) {
      row[`y${y}` as const] = byYear.get(y)?.get(round) ?? null;
    }
    rows.push(row);
  }
  return rows;
}
