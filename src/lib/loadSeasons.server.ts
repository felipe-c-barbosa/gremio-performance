import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { COMPARISON_YEARS } from "./seasons.config";
import { parseSeasonData, type SeasonData } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");

export function createEmptySeasonData(year: number): SeasonData {
  return {
    year,
    team: "Grêmio",
    source: "pre-season",
    rounds: [],
    summary: {
      played: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0,
      finalPosition: null,
      pointsPercentage: 0,
      averageElo: null,
      eloCovered: 0,
      finalElo: null,
    },
  };
}

/**
 * Carrega todos os JSONs configurados em `COMPARISON_YEARS` em tempo de build (`output: "export"`).
 */
export function loadSeasonsServer(): SeasonData[] {
  return COMPARISON_YEARS.map((year) => {
    const filePath = path.join(DATA_DIR, `${year}.json`);
    if (!existsSync(filePath)) {
      throw new Error(`Missing season data file: data/${year}.json`);
    }
    const raw = JSON.parse(readFileSync(filePath, "utf8")) as unknown;
    return parseSeasonData(raw);
  });
}
