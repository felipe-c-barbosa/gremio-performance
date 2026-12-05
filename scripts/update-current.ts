import path from "node:path";
import { readFileSync, existsSync } from "node:fs";
import * as cheerio from "cheerio";
import api from "campeonato-brasileiro-api";
import { CURRENT_SEASON_YEAR } from "../src/lib/seasons.config";
import {
  writeSeasonJson,
  parseOpenFootballSerieA,
  buildSeasonFromMatches,
  createEmptySeason,
  fetchSerieAText,
  isGremio,
  OPENFOOTBALL_SERIE_A_BASE,
  type ParsedMatch,
} from "./lib/openfootballBrazil";
import { buildGremioEloByRound } from "./lib/eloHistory";
import { fillEloForSeason } from "./lib/fillElo";
import { finalizeSeasonWithElo } from "./lib/eloMerge";
import { mergeGeRoundsIntoSeason } from "./lib/seasonMerge";
import {
  collectSupplementalEloMatches,
  fillLeagueAverageFromGeTable,
  geSeasonMatchesYear,
  openFootballScoredMatchdays,
} from "./lib/geEnrichment";
import {
  collectGeBackfillMatches,
  mergeMatchesPreferExisting,
} from "./lib/geRoundApi";
import type { RoundEntry, SeasonData } from "../src/lib/types";
import { seasonDataSchema } from "../src/lib/types";

const ROOT = path.join(__dirname, "..");

function resolveTargetYear(): number {
  const cliArg = process.argv.find((a) => a.startsWith("--year="));
  const raw = cliArg?.split("=")[1] ?? process.env.SEASON_YEAR;
  if (raw) {
    const parsed = Number(raw);
    if (Number.isInteger(parsed) && parsed >= 2000 && parsed <= 2100) {
      return parsed;
    }
    throw new Error(`Invalid target season year: ${raw}`);
  }
  return CURRENT_SEASON_YEAR;
}

const TARGET_YEAR = resolveTargetYear();
const OUT = path.join(ROOT, "data", `${TARGET_YEAR}.json`);

type GeCompetitionResult = Awaited<ReturnType<typeof api.getCompetition>>;

type GeCompetitionSnapshot = {
  seasonMatchesTarget: boolean;
  detectedSeason: string | number | null;
  exposedRound: number;
  resourceId: string | null;
  phaseSlug: string | null;
  matches: {
    status: string;
    scoreHome: number | null;
    scoreAway: number | null;
  }[];
  tableEntries: { name: string; points: number; position?: number }[];
};

function loadExisting(): SeasonData | null {
  if (!existsSync(OUT)) return null;
  try {
    const raw = JSON.parse(readFileSync(OUT, "utf8"));
    return seasonDataSchema.parse(raw);
  } catch {
    return null;
  }
}

function geSourceIds(comp: GeCompetitionResult): {
  resourceId: string | null;
  phaseSlug: string | null;
} {
  const src = comp.competition?.source as
    | { resourceId?: string | null; tUUID?: string | null }
    | undefined;
  return {
    resourceId: src?.resourceId ?? src?.tUUID ?? null,
    phaseSlug: comp.competition?.phase?.slug ?? null,
  };
}

function extractGeSnapshot(comp: GeCompetitionResult): GeCompetitionSnapshot {
  const exposedRound = comp.rounds?.[0]?.number ?? 0;
  const { resourceId, phaseSlug } = geSourceIds(comp);
  const detectedSeason = comp.competition?.season ?? null;
  const seasonMatchesTarget = geSeasonMatchesYear(TARGET_YEAR, {
    season: detectedSeason,
    phaseSlug,
  });
  const matches = (comp.matches ?? []).map((m) => ({
    status: m.status ?? "",
    scoreHome: m.score?.home ?? null,
    scoreAway: m.score?.away ?? null,
  }));
  const tableEntries = (comp.tables?.[0]?.entries ?? []).map((e) => ({
    name: e.team?.name ?? "",
    points: e.points ?? 0,
    position: typeof e.position === "number" ? e.position : undefined,
  }));
  return {
    seasonMatchesTarget,
    detectedSeason,
    exposedRound,
    resourceId,
    phaseSlug,
    matches,
    tableEntries,
  };
}

/** Merge finished Grêmio matches from a pre-fetched GE payload into existing season. */
function buildFromGloboComp(
  comp: GeCompetitionResult,
  existing: SeasonData | null,
  sourceLabel = "ge.globo.com (campeonato-brasileiro-api merge)"
): SeasonData {
  const matches = comp.matches ?? [];
  const tables = comp.tables?.[0]?.entries ?? [];
  const gremioStanding = tables.find((e) => isGremio(e.team?.name ?? ""));
  const tablePos = gremioStanding?.position ?? 10;

  const byRound = new Map<number, RoundEntry>();
  if (existing) {
    for (const r of existing.rounds) {
      byRound.set(r.round, r);
    }
  }

  for (const m of matches) {
    if (m.status !== "finished") continue;
    if (!m.score || m.score.home == null || m.score.away == null) continue;
    const round = m.round ?? 0;
    if (!round) continue;

    const home = m.homeTeam?.name ?? "";
    const away = m.awayTeam?.name ?? "";
    const gHome = isGremio(home);
    const gAway = isGremio(away);
    if (!gHome && !gAway) continue;

    const scoreFor = gHome ? m.score.home : m.score.away;
    const scoreAgainst = gHome ? m.score.away : m.score.home;
    let result: "W" | "D" | "L";
    let pointsGained: 0 | 1 | 3;
    if (scoreFor > scoreAgainst) {
      result = "W";
      pointsGained = 3;
    } else if (scoreFor === scoreAgainst) {
      result = "D";
      pointsGained = 1;
    } else {
      result = "L";
      pointsGained = 0;
    }

    const kept = byRound.get(round);
    const entry: RoundEntry = {
      round,
      date: m.date ?? new Date().toISOString().slice(0, 10),
      opponent: gHome ? away : home,
      homeAway: gHome ? "H" : "A",
      scoreFor,
      scoreAgainst,
      result,
      pointsGained,
      accumulatedPoints: 0,
      tablePosition: tablePos,
    };
    if (kept && typeof kept.elo === "number") {
      entry.elo = kept.elo;
    }
    if (kept && typeof kept.leagueAveragePoints === "number") {
      entry.leagueAveragePoints = kept.leagueAveragePoints;
    }
    byRound.set(round, entry);
  }

  const sortedRounds = [...byRound.keys()].sort((a, b) => a - b);
  let acc = 0;
  const rounds: RoundEntry[] = sortedRounds.map((rn) => {
    const r = byRound.get(rn)!;
    acc += r.pointsGained;
    return { ...r, accumulatedPoints: acc };
  });

  const played = rounds.length;
  const wins = rounds.filter((r) => r.result === "W").length;
  const draws = rounds.filter((r) => r.result === "D").length;
  const losses = rounds.filter((r) => r.result === "L").length;
  const goalsFor = rounds.reduce((s, r) => s + r.scoreFor, 0);
  const goalsAgainst = rounds.reduce((s, r) => s + r.scoreAgainst, 0);
  const points = rounds.at(-1)?.accumulatedPoints ?? 0;
  const maxPts = played * 3;
  const pointsPercentage =
    maxPts > 0 ? Math.round((points / maxPts) * 1000) / 10 : 0;

  return finalizeSeasonWithElo(
    seasonDataSchema.parse({
      year: TARGET_YEAR,
      team: "Grêmio",
      updatedAt: new Date().toISOString(),
      source: sourceLabel,
      rounds,
      summary: {
        played,
        wins,
        draws,
        losses,
        goalsFor,
        goalsAgainst,
        points,
        finalPosition: played >= 38 ? tablePos : null,
        pointsPercentage,
      },
    })
  );
}

async function fetchGeCompetitionOnce(): Promise<{
  comp: GeCompetitionResult | null;
  snapshot: GeCompetitionSnapshot | null;
}> {
  try {
    const comp = await api.getCompetition("a", {});
    const snapshot = extractGeSnapshot(comp);
    if (!snapshot.seasonMatchesTarget) {
      console.log(
        `GE está exibindo temporada "${snapshot.detectedSeason ?? snapshot.phaseSlug ?? "desconhecida"}" (alvo: ${TARGET_YEAR}) — ignorando payload do GE.`
      );
      return { comp: null, snapshot };
    }
    return { comp, snapshot };
  } catch (e) {
    console.warn("GE competition fetch failed:", (e as Error).message);
    return { comp: null, snapshot: null };
  }
}

function ofTeamNames(matches: ParsedMatch[]): string[] {
  const names = new Set<string>();
  for (const m of matches) {
    names.add(m.home);
    names.add(m.away);
  }
  return [...names];
}

async function persistSeason(
  data: SeasonData,
  label: string,
  options?: {
    ofMatches?: ParsedMatch[];
    geSnapshot?: GeCompetitionSnapshot | null;
    supplementalMatches?: ParsedMatch[];
  }
) {
  let season = data;
  const ofMatches = options?.ofMatches ?? [];
  const ofNames = ofTeamNames(ofMatches);
  const ofDays = openFootballScoredMatchdays(ofMatches);
  const supplemental = mergeMatchesPreferExisting(
    options?.supplementalMatches ?? [],
    collectSupplementalEloMatches(season, ofDays, ofNames)
  );

  if (options?.geSnapshot?.seasonMatchesTarget) {
    season = fillLeagueAverageFromGeTable(season, {
      tableEntries: options.geSnapshot.tableEntries,
      exposedRound: options.geSnapshot.exposedRound,
      exposedMatches: options.geSnapshot.matches,
    });
  }

  const eloMap = await buildGremioEloByRound(TARGET_YEAR, {
    supplementalMatches: supplemental,
  });
  const filled = fillEloForSeason(season, eloMap);
  const out = finalizeSeasonWithElo(filled);
  writeSeasonJson(OUT, out);
  console.log(
    `${label} -> ${OUT} (${out.rounds.length} rounds, elo ${out.summary.eloCovered ?? 0}/${out.summary.played}).`
  );
}

async function loadGeBackfill(
  ofMatches: ParsedMatch[],
  geSnapshot: GeCompetitionSnapshot | null
): Promise<ParsedMatch[]> {
  if (
    !geSnapshot?.seasonMatchesTarget ||
    !geSnapshot.resourceId ||
    !geSnapshot.phaseSlug ||
    geSnapshot.exposedRound < 1
  ) {
    return [];
  }
  try {
    const extra = await collectGeBackfillMatches({
      resourceId: geSnapshot.resourceId,
      phaseSlug: geSnapshot.phaseSlug,
      exposedRound: geSnapshot.exposedRound,
      ofMatches,
      ofNames: ofTeamNames(ofMatches),
    });
    if (extra.length) {
      console.log(
        `GE jogos API: ${extra.length} finished matches backfilled (through round ${geSnapshot.exposedRound}).`
      );
    }
    return extra;
  } catch (e) {
    console.warn("GE jogos backfill failed:", (e as Error).message);
    return [];
  }
}

async function main() {
  const updatedAt = new Date().toISOString();
  const prev = loadExisting();
  const { comp: geComp, snapshot: geSnapshot } = await fetchGeCompetitionOnce();
  const gePreview = geComp ? buildFromGloboComp(geComp, prev) : null;

  try {
    const txt = await fetchSerieAText(TARGET_YEAR);
    const matches = parseOpenFootballSerieA(txt, TARGET_YEAR);
    if (matches.length > 0) {
      const geBackfill = await loadGeBackfill(matches, geSnapshot);
      const combined = mergeMatchesPreferExisting(matches, geBackfill);
      let data = buildSeasonFromMatches(TARGET_YEAR, combined, {
        updatedAt,
        source:
          geBackfill.length > 0
            ? `${OPENFOOTBALL_SERIE_A_BASE}/${TARGET_YEAR}_br1.txt + ge.globo.com (jogos API)`
            : `${OPENFOOTBALL_SERIE_A_BASE}/${TARGET_YEAR}_br1.txt`,
        previousSeason: prev,
      });
      if (gePreview) {
        data = mergeGeRoundsIntoSeason(data, gePreview);
      }
      await persistSeason(
        data,
        geBackfill.length > 0 ? "OpenFootball + GE jogos" : "OpenFootball",
        {
          ofMatches: matches,
          geSnapshot,
          supplementalMatches: geBackfill,
        }
      );
      return;
    }
    console.warn(
      `OpenFootball ${TARGET_YEAR}: TXT fetched but parsed 0 matches (pré-temporada ou mudança de formato).`
    );
  } catch (e) {
    console.warn(`OpenFootball ${TARGET_YEAR} unavailable:`, (e as Error).message);
  }

  if (geSnapshot?.seasonMatchesTarget) {
    try {
      const geBackfill = await loadGeBackfill([], geSnapshot);
      if (geBackfill.length > 0) {
        const data = buildSeasonFromMatches(TARGET_YEAR, geBackfill, {
          updatedAt,
          source: "ge.globo.com (jogos API)",
          previousSeason: prev,
        });
        await persistSeason(data, "GE jogos API", {
          geSnapshot,
          supplementalMatches: geBackfill,
        });
        return;
      }
    } catch (e) {
      console.warn("GE jogos API season failed:", (e as Error).message);
    }

    if (gePreview) {
      await persistSeason(gePreview, "GE API merge", { geSnapshot });
      return;
    }

    try {
      const url = "https://ge.globo.com/futebol/brasileirao-serie-a/";
      const res = await fetch(url);
      if (!res.ok) throw new Error(`GE fetch ${res.status}`);
      const html = await res.text();
      const $ = cheerio.load(html);
      if (!$("#scriptReact").length) {
        throw new Error("GE page missing #scriptReact");
      }
      const comp = await api.getCompetition("a", { html });
      const snap = extractGeSnapshot(comp);
      if (snap.seasonMatchesTarget) {
        const data = buildFromGloboComp(
          comp,
          prev,
          "ge.globo.com (cheerio check + campeonato-brasileiro-api)"
        );
        await persistSeason(data, "GE fetch", { geSnapshot: snap });
        return;
      }
    } catch (e) {
      console.error("GE HTML fallback failed:", e);
    }
  }

  // Pré-temporada: nenhuma fonte tem jogos da temporada alvo ainda.
  if (geSnapshot && !geSnapshot.seasonMatchesTarget) {
    const out = prev ?? createEmptySeason(TARGET_YEAR, { updatedAt });
    if (!prev) {
      writeSeasonJson(OUT, out);
    }
    console.log(
      `Pré-temporada ${TARGET_YEAR}: mantendo ${OUT} sem alterações (${out.rounds.length} rounds).`
    );
    return;
  }

  console.error(`All update strategies failed for ${TARGET_YEAR}.`);
  process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
