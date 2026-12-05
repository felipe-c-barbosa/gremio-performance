import path from "node:path";
import { readFileSync, existsSync } from "node:fs";
import api from "campeonato-brasileiro-api";
import { CURRENT_SEASON_YEAR } from "../src/lib/seasons.config";
import {
  fetchSerieAText,
  parseOpenFootballSerieA,
} from "./lib/openfootballBrazil";
import { geSeasonMatchesYear } from "./lib/geEnrichment";
import {
  fetchGeRoundJogos,
  geJogoHasFinishedGremio,
} from "./lib/geRoundApi";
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
const DATA = path.join(ROOT, "data", `${TARGET_YEAR}.json`);

function loadSeason() {
  if (!existsSync(DATA)) {
    console.error(`healthcheck: data/${TARGET_YEAR}.json not found`);
    process.exit(1);
  }
  return seasonDataSchema.parse(JSON.parse(readFileSync(DATA, "utf8")));
}

type GeCheckResult =
  | { status: "pre-season"; detectedSeason: string | number | null }
  | { status: "active"; missingRounds: number[] };

async function checkGeSeason(haveRounds: Set<number>): Promise<GeCheckResult> {
  const comp = await api.getCompetition("a", {});
  const exposedRound = comp.rounds?.[0]?.number ?? 0;
  const src = comp.competition?.source as
    | { resourceId?: string | null; tUUID?: string | null }
    | undefined;
  const resourceId = src?.resourceId ?? src?.tUUID ?? null;
  const phaseSlug = comp.competition?.phase?.slug ?? null;
  const detectedSeason = comp.competition?.season ?? null;

  if (!geSeasonMatchesYear(TARGET_YEAR, { season: detectedSeason, phaseSlug })) {
    return { status: "pre-season", detectedSeason };
  }

  if (!resourceId || !phaseSlug || exposedRound < 1) {
    throw new Error("GE competition metadata missing resourceId/phase");
  }

  const missing: number[] = [];
  const checks: Promise<void>[] = [];
  for (let round = 1; round <= exposedRound; round++) {
    if (haveRounds.has(round)) continue;
    checks.push(
      fetchGeRoundJogos(resourceId, phaseSlug, round).then((jogos) => {
        if (jogos.some(geJogoHasFinishedGremio)) {
          missing.push(round);
        }
      })
    );
  }
  await Promise.all(checks);
  return { status: "active", missingRounds: missing.sort((a, b) => a - b) };
}

async function main() {
  const season = loadSeason();
  const jsonRounds = season.rounds.length;

  let geStatus: GeCheckResult | null = null;
  try {
    geStatus = await checkGeSeason(new Set(season.rounds.map((r) => r.round)));
  } catch (e) {
    console.warn("healthcheck: GE comparison skipped:", (e as Error).message);
  }

  if (geStatus?.status === "pre-season" && jsonRounds === 0) {
    console.log(
      `healthcheck: pre-season ok for ${TARGET_YEAR} (GE still on ${geStatus.detectedSeason ?? "previous season"}, 0 rounds recorded).`
    );
    return;
  }

  if (geStatus?.status === "active" && geStatus.missingRounds.length > 0) {
    console.error(
      `healthcheck: stale data for ${TARGET_YEAR} — JSON missing finished Grêmio rounds: ${geStatus.missingRounds.join(", ")}`
    );
    process.exit(1);
  }

  if (jsonRounds === 0) {
    if (geStatus?.status === "active") {
      console.log(
        `healthcheck: ${TARGET_YEAR} active on GE, Grêmio has 0 finished rounds so far — ok.`
      );
      return;
    }
    console.log(
      `healthcheck: ${TARGET_YEAR} has 0 rounds and GE is unavailable — treating as pre-season.`
    );
    return;
  }

  try {
    const txt = await fetchSerieAText(TARGET_YEAR);
    const parsed = parseOpenFootballSerieA(txt, TARGET_YEAR);
    if (parsed.length === 0) {
      console.error(
        `healthcheck: OpenFootball ${TARGET_YEAR} TXT fetched but parser returned 0 matches (format regression?)`
      );
      process.exit(1);
    }
  } catch (e) {
    console.warn(
      `healthcheck: OpenFootball ${TARGET_YEAR} fetch skipped:`,
      (e as Error).message
    );
  }

  const lastRound = season.rounds.at(-1)!;
  const lastGame = new Date(`${lastRound.date}T12:00:00Z`);
  const daysSinceGame =
    (Date.now() - lastGame.getTime()) / (1000 * 60 * 60 * 24);

  if (daysSinceGame > 14) {
    console.warn(
      `healthcheck: last recorded game was ${Math.floor(daysSinceGame)} days ago (round ${lastRound.round}) — ok if off-season`
    );
  }

  console.log(
    `healthcheck: ok (${TARGET_YEAR}, ${jsonRounds} rounds, last game ${lastRound.date}, ${season.summary.points} pts)`
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
