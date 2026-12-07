"use client";

import { useCallback, useMemo, useState } from "react";
import type { SeasonData } from "@/lib/types";
import type { SubstackFeed } from "@/lib/posts";
import {
  buildCampaignXRay,
  COMPARISON_YEARS,
  CURRENT_SEASON_YEAR,
  latestRoundOfSeason,
  type ComparisonPreset,
  type ComparisonYear,
  type RoundRange,
} from "@/lib/data";
import { CampaignXRay } from "./CampaignXRay";
import { SeasonSummaryCards } from "./SeasonSummaryCards";
import { DashboardCharts } from "./charts/DashboardCharts";
import { SeasonFilterBar } from "./charts/SeasonFilterBar";
import { CurrentSeasonMatchesTable } from "./CurrentSeasonMatchesTable";
import { SubstackPostsSection } from "./SubstackPostsSection";

type ViewMode = "through-current" | "first-half" | "second-half" | "full";

type Props = {
  seasons: SeasonData[];
  feed: SubstackFeed;
};

export function DashboardWorkspace({ seasons, feed }: Props) {
  const byYear = useMemo(
    () => new Map(seasons.map((s) => [s.year, s])),
    [seasons]
  );

  const currentSeason = byYear.get(CURRENT_SEASON_YEAR);
  const currentRound = latestRoundOfSeason(currentSeason);
  const hasActiveProgress = currentRound > 0 && currentRound < 38;

  const [viewMode, setViewMode] = useState<ViewMode>(
    hasActiveProgress ? "through-current" : "full"
  );
  const [zoomXAxis, setZoomXAxis] = useState<boolean>(hasActiveProgress);
  const [hiddenYears, setHiddenYears] = useState<Set<number>>(() => new Set());
  const [focusedYear, setFocusedYear] = useState<number | null>(null);

  const compareRange = useMemo<RoundRange | null>(() => {
    if (viewMode === "through-current" && hasActiveProgress) {
      return { start: 1, end: currentRound };
    }
    if (viewMode === "first-half") {
      return { start: 1, end: 19 };
    }
    if (viewMode === "second-half") {
      return { start: 20, end: 38 };
    }
    return null;
  }, [viewMode, hasActiveProgress, currentRound]);

  const chartRange = useMemo<RoundRange>(() => {
    if (zoomXAxis && compareRange != null) {
      if (compareRange.start === 1) {
        return { start: 1, end: Math.max(compareRange.end, 6) };
      }
      return compareRange;
    }
    return { start: 1, end: 38 };
  }, [zoomXAxis, compareRange]);

  const xray = useMemo(
    () => buildCampaignXRay(seasons, CURRENT_SEASON_YEAR),
    [seasons]
  );

  const toggleYear = useCallback((year: ComparisonYear) => {
    setHiddenYears((prev) => {
      const next = new Set(prev);
      if (next.has(year)) next.delete(year);
      else next.add(year);
      return next;
    });
  }, []);

  const applyPreset = useCallback((preset: ComparisonPreset) => {
    const visible = new Set<number>(preset.years);
    const hidden = new Set<number>();
    for (const y of COMPARISON_YEARS) {
      if (!visible.has(y)) hidden.add(y);
    }
    setHiddenYears(hidden);
  }, []);

  const handleViewModeChange = useCallback((next: ViewMode) => {
    setViewMode(next);
    if (next === "full") {
      setZoomXAxis(false);
    } else {
      setZoomXAxis(true);
    }
  }, []);

  return (
    <div className="space-y-10">
      <CampaignXRay xray={xray} />

      <SeasonFilterBar
        currentRound={currentRound}
        hasActiveProgress={hasActiveProgress}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        zoomXAxis={zoomXAxis}
        onZoomXAxisChange={setZoomXAxis}
        hiddenYears={hiddenYears}
        focusedYear={focusedYear}
        onToggleYear={toggleYear}
        onFocusYear={setFocusedYear}
        onApplyPreset={applyPreset}
      />

      <SeasonSummaryCards
        byYear={byYear}
        compareRange={compareRange}
        hiddenYears={hiddenYears}
        focusedYear={focusedYear}
        onToggleYear={toggleYear}
        onFocusYear={setFocusedYear}
      />

      <DashboardCharts
        seasons={seasons}
        byYear={byYear}
        viewMode={viewMode}
        zoomXAxis={zoomXAxis}
        compareRange={compareRange}
        chartRange={chartRange}
        hiddenYears={hiddenYears}
        focusedYear={focusedYear}
      />

      <CurrentSeasonMatchesTable seasons={seasons} />

      <SubstackPostsSection feed={feed} />

      <footer className="border-t border-white/5 pt-6 text-center text-xs text-zinc-600">
        Temporadas: {COMPARISON_YEARS.join(", ")} · Dados históricos:{" "}
        <a
          className="text-[#7ec8f5] underline-offset-2 hover:underline"
          href="https://github.com/openfootball/south-america/tree/master/brazil"
          target="_blank"
          rel="noreferrer"
        >
          openfootball/south-america
        </a>
        {" · "}
        Atualização {CURRENT_SEASON_YEAR}: OpenFootball / Globo Esporte. Elo e
        média da liga: ver README.
      </footer>
    </div>
  );
}
