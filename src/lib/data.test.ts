import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildAccumulatedRows,
  buildCampaignXRay,
  buildHomeAwayStats,
  buildRollingFormRows,
  eloDeltaAtRound,
  sliceSeasonByRange,
  sliceSeasonThroughRound,
} from "./data";
import type { RoundEntry, SeasonData } from "./types";

function makeRound(
  round: number,
  result: "W" | "D" | "L",
  opts?: Partial<RoundEntry>
): RoundEntry {
  const pointsGained = result === "W" ? 3 : result === "D" ? 1 : 0;
  return {
    round,
    date: `2027-04-${String(round).padStart(2, "0")}`,
    opponent: `Time ${round}`,
    homeAway: round % 2 === 1 ? "H" : "A",
    scoreFor: result === "W" ? 2 : result === "D" ? 1 : 0,
    scoreAgainst: result === "L" ? 2 : result === "D" ? 1 : 0,
    result,
    pointsGained,
    accumulatedPoints: 0,
    tablePosition: 10,
    elo: 1000 + round * 2,
    leagueAveragePoints: round * 1.3,
    ...opts,
  };
}

function makeSeason(year: number, results: ("W" | "D" | "L")[]): SeasonData {
  let acc = 0;
  const rounds = results.map((res, idx) => {
    const r = makeRound(idx + 1, res);
    acc += r.pointsGained;
    return { ...r, accumulatedPoints: acc };
  });
  const wins = rounds.filter((r) => r.result === "W").length;
  const draws = rounds.filter((r) => r.result === "D").length;
  const losses = rounds.filter((r) => r.result === "L").length;
  const played = rounds.length;
  const points = rounds.at(-1)?.accumulatedPoints ?? 0;
  return {
    year,
    team: "Grêmio",
    rounds,
    summary: {
      played,
      wins,
      draws,
      losses,
      goalsFor: rounds.reduce((s, r) => s + r.scoreFor, 0),
      goalsAgainst: rounds.reduce((s, r) => s + r.scoreAgainst, 0),
      points,
      finalPosition: played >= 38 ? 8 : null,
      pointsPercentage: played > 0 ? Math.round((points / (played * 3)) * 1000) / 10 : 0,
      averageElo: played > 0 ? 1010 : null,
      eloCovered: played,
      finalElo: rounds.at(-1)?.elo ?? null,
    },
  };
}

describe("sliceSeasonThroughRound", () => {
  it("slices points, record, Elo, and league context through round N", () => {
    const s = makeSeason(2026, ["W", "D", "L", "W", "W"]);
    const snap = sliceSeasonThroughRound(s, 3);
    assert.equal(snap.isSliced, true);
    assert.equal(snap.played, 3);
    assert.equal(snap.points, 4);
    assert.equal(snap.wins, 1);
    assert.equal(snap.draws, 1);
    assert.equal(snap.losses, 1);
    assert.equal(snap.elo, 1006);
    assert.ok(snap.vsLeague != null);
  });

  it("handles pre-season (0 rounds) safely without NaN", () => {
    const empty = makeSeason(2027, []);
    const snap = sliceSeasonThroughRound(empty, null);
    assert.equal(snap.played, 0);
    assert.equal(snap.points, 0);
    assert.equal(snap.pointsPercentage, 0);
    assert.equal(snap.position, null);
    assert.equal(snap.elo, null);
  });

  it("slices second half (20–38) and resets accumulated points from round 20", () => {
    // 22 rounds: first 19 all L (0 pts), rounds 20-22 are W, D, W (7 pts in 2nd half)
    const results: ("W" | "D" | "L")[] = [
      ...Array<"L">(19).fill("L"),
      "W",
      "D",
      "W",
    ];
    const s = makeSeason(2026, results);
    const range = { start: 20, end: 38 };
    const snap = sliceSeasonByRange(s, range);
    assert.equal(snap.played, 3);
    assert.equal(snap.points, 7);
    assert.equal(snap.wins, 2);
    assert.equal(snap.draws, 1);

    const accRows = buildAccumulatedRows([s], range);
    assert.equal(accRows[0]!.round, 20);
    assert.equal(accRows[0]!.y2026, 3);
    assert.equal(accRows[1]!.y2026, 4);
    assert.equal(accRows[2]!.y2026, 7);
  });
});

describe("buildCampaignXRay", () => {
  it("returns pre-season summary with median and mean when current season has 0 rounds", () => {
    const s2027 = makeSeason(2027, []);
    const s2026 = makeSeason(2026, ["W", "D", "L"]); // 4 pts
    const s2025 = makeSeason(2025, ["W", "D", "D"]); // 5 pts
    const s2023 = makeSeason(2023, ["W", "W", "W"]); // 9 pts
    const xrayOdd = buildCampaignXRay([s2027, s2026, s2025, s2023], 2027);
    assert.equal(xrayOdd.mode, "pre-season");
    assert.equal(xrayOdd.lastCompleted?.year, 2026);
    assert.equal(xrayOdd.bestHistorical?.year, 2023);
    assert.equal(xrayOdd.historicalMedianPoints, 5);
    assert.equal(xrayOdd.historicalAvgPoints, 6);

    // Even count: [4, 9] -> median 6.5
    const xrayEven = buildCampaignXRay([s2027, s2026, s2023], 2027);
    assert.equal(xrayEven.mode, "pre-season");
    assert.equal(xrayEven.historicalMedianPoints, 6.5);
  });

  it("returns active campaign metrics, rank, and projection when current season has games", () => {
    const s2027 = makeSeason(2027, ["W", "W", "D", "W", "L"]); // 10 pts
    const s2026 = makeSeason(2026, ["L", "D", "W", "L", "D"]); // 5 pts
    const s2023 = makeSeason(2023, ["W", "W", "W", "W", "D"]); // 13 pts
    const xray = buildCampaignXRay([s2027, s2026, s2023], 2027);
    assert.equal(xray.mode, "active");
    assert.equal(xray.currentRound, 5);
    assert.equal(xray.points, 10);
    assert.equal(xray.rankAtRound.rank, 2);
    assert.equal(xray.rankAtRound.bestYear, 2023);
    assert.equal(xray.rankAtRound.deltaVsPrev, 5);
    assert.equal(xray.recentForm.points, 10);
    assert.equal(xray.projectedPoints38, 76);
    assert.equal(xray.distanceTo45, 35);
    assert.equal(eloDeltaAtRound(s2027, 5), 2);
  });
});

describe("buildHomeAwayStats & buildRollingFormRows", () => {
  it("splits home and away performance accurately", () => {
    // R1(H)=W(3), R2(A)=L(0), R3(H)=W(3), R4(A)=D(1)
    const s2026 = makeSeason(2026, ["W", "L", "W", "D"]);
    const stats = buildHomeAwayStats([s2026], null);
    assert.equal(stats.length, 1);
    assert.equal(stats[0]!.home.points, 6);
    assert.equal(stats[0]!.home.pointsPct, 100);
    assert.equal(stats[0]!.away.points, 1);
    assert.equal(stats[0]!.away.played, 2);
  });

  it("computes 5-match rolling points starting on round 5", () => {
    const s2026 = makeSeason(2026, ["W", "D", "L", "W", "W", "D"]); // R5=10, R6=8
    const rows = buildRollingFormRows([s2026], 5);
    assert.equal(rows[3]!.y2026, null);
    assert.equal(rows[4]!.y2026, 10);
    assert.equal(rows[5]!.y2026, 8);
  });

  it("orders Elo deltas, rolling form, and X-Ray chronologically when rounds are postponed", () => {
    // Mirrors the real 2026 postponed R21 case:
    // R17 (May 23, W), R18 (May 30, L), R19 (Jul 17, L), R20 (Jul 26, D, elo 998.6),
    // R22 (Aug 08, W, elo 1008.9), R21 postponed to Sep 16 (L, elo 969.73)
    const rounds: RoundEntry[] = [
      makeRound(17, "W", { date: "2026-05-23", elo: 1015.38 }),
      makeRound(18, "L", { date: "2026-05-30", elo: 1005.49 }),
      makeRound(19, "L", { date: "2026-07-17", elo: 996.01 }),
      makeRound(20, "D", { date: "2026-07-26", elo: 998.6 }),
      makeRound(21, "L", { date: "2026-09-16", elo: 969.73 }),
      makeRound(22, "W", { date: "2026-08-08", elo: 1008.9 }),
    ];
    const season: SeasonData = {
      year: 2026,
      team: "Grêmio",
      rounds,
      summary: {
        played: 6,
        wins: 2,
        draws: 1,
        losses: 3,
        goalsFor: 5,
        goalsAgainst: 7,
        points: 7,
        finalPosition: null,
        pointsPercentage: 38.9,
        averageElo: 999,
        eloCovered: 6,
        finalElo: 969.73,
      },
    };

    // R22 happened right after R20 -> +10.30 (not +39.17 vs postponed R21)
    assert.equal(eloDeltaAtRound(season, 22), 10.3);

    // Rolling form for R22 uses [R17, R18, R19, R20, R22] = 3+0+0+1+3 = 7
    const formRows = buildRollingFormRows([season], 5);
    assert.equal(formRows[21]!.y2026, 7);
    // Rolling form for postponed R21 uses [R18, R19, R20, R22, R21] = 0+0+1+3+0 = 4
    assert.equal(formRows[20]!.y2026, 4);

    // X-Ray lastMatch should be the chronologically latest match (postponed R21 on Sep 16)
    const xray = buildCampaignXRay([season], 2026);
    assert.equal(xray.mode, "active");
    assert.equal(xray.lastMatch.round, 21);
    assert.equal(xray.recentForm.points, 4);
  });
});
