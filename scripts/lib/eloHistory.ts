import {
  parseOpenFootballSerieA,
  fetchSerieAText,
  isGremio,
  type ParsedMatch,
} from "./openfootballBrazil";
import { EloEngine, normalizeTeamKey } from "./eloEngine";

const WARMUP_START_YEAR = 2018;

type TaggedMatch = ParsedMatch & { seasonYear: number };

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export type BuildEloOptions = {
  /**
   * Extra scored matches for `throughYear` (e.g. Globo Esporte rounds that
   * OpenFootball has not scored yet). Deduped against OF by matchday+teams.
   */
  supplementalMatches?: ParsedMatch[];
};

/**
 * Reprocessa Série A (2018..throughYear) em ordem cronológica e devolve,
 * para cada rodada em que o Grêmio jogou na Série A, o Elo após o jogo.
 * Em anos sem Grêmio na A (ex.: 2022), não há chaves — o Elo do clube não
 * é atualizado nesses jogos (congelado implicitamente).
 */
export async function buildGremioEloByRound(
  throughYear: number,
  options?: BuildEloOptions
): Promise<Map<string, number>> {
  const matches: TaggedMatch[] = [];
  for (let y = WARMUP_START_YEAR; y <= throughYear; y++) {
    let txt: string;
    try {
      txt = await fetchSerieAText(y);
    } catch (e) {
      if (y === throughYear) {
        console.warn(
          `OpenFootball ${y} indisponível para Elo (pré-temporada ou atraso):`,
          (e as Error).message
        );
        continue;
      }
      throw e;
    }
    const parsed = parseOpenFootballSerieA(txt, y);
    for (const m of parsed) {
      matches.push({ ...m, seasonYear: y });
    }
  }

  const seen = new Set(
    matches.map(
      (m) =>
        `${m.seasonYear}:${m.matchday}:${normalizeTeamKey(m.home)}:${normalizeTeamKey(m.away)}`
    )
  );
  for (const m of options?.supplementalMatches ?? []) {
    const key = `${throughYear}:${m.matchday}:${normalizeTeamKey(m.home)}:${normalizeTeamKey(m.away)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    matches.push({ ...m, seasonYear: throughYear });
  }

  matches.sort((a, b) => {
    const d = a.dateIso.localeCompare(b.dateIso);
    if (d !== 0) return d;
    if (a.seasonYear !== b.seasonYear) return a.seasonYear - b.seasonYear;
    return a.matchday - b.matchday;
  });

  const engine = new EloEngine();
  const out = new Map<string, number>();

  for (const m of matches) {
    engine.applyMatch(m.home, m.away, m.homeGoals, m.awayGoals);
    if (isGremio(m.home) || isGremio(m.away)) {
      const gName = isGremio(m.home) ? m.home : m.away;
      const elo = round2(engine.get(normalizeTeamKey(gName)));
      out.set(`${m.seasonYear}:${m.matchday}`, elo);
    }
  }

  return out;
}
