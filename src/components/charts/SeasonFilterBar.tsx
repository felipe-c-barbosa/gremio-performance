"use client";

import {
  COMPARISON_PRESETS,
  COMPARISON_YEARS,
  CURRENT_SEASON_YEAR,
  YEAR_LINE_COLORS,
  type ComparisonPreset,
  type ComparisonYear,
} from "@/lib/data";

type ViewMode = "through-current" | "first-half" | "second-half" | "full";

type Props = {
  currentRound: number;
  hasActiveProgress: boolean;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  zoomXAxis: boolean;
  onZoomXAxisChange: (zoom: boolean) => void;
  hiddenYears: Set<number>;
  focusedYear: number | null;
  onToggleYear: (year: ComparisonYear) => void;
  onFocusYear: (year: number | null) => void;
  onApplyPreset: (preset: ComparisonPreset) => void;
};

function isPresetActive(
  preset: ComparisonPreset,
  hiddenYears: Set<number>
): boolean {
  const expectedVisible = new Set<number>(preset.years);
  for (const y of COMPARISON_YEARS) {
    const isVisible = !hiddenYears.has(y);
    if (isVisible !== expectedVisible.has(y)) return false;
  }
  return true;
}

export function SeasonFilterBar({
  currentRound,
  hasActiveProgress,
  viewMode,
  onViewModeChange,
  zoomXAxis,
  onZoomXAxisChange,
  hiddenYears,
  focusedYear,
  onToggleYear,
  onFocusYear,
  onApplyPreset,
}: Props) {
  return (
    <div className="sticky top-2 z-20 rounded-2xl border border-white/10 bg-zinc-950/90 p-3.5 shadow-xl shadow-black/50 backdrop-blur-md sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Recorte de rodadas */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Recorte
          </span>
          <div className="inline-flex rounded-lg border border-white/10 bg-zinc-900 p-0.5 text-xs">
            {hasActiveProgress && (
              <button
                type="button"
                onClick={() => onViewModeChange("through-current")}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  viewMode === "through-current"
                    ? "bg-[#0E72BC] text-white"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Até R{currentRound}
              </button>
            )}
            <button
              type="button"
              onClick={() => onViewModeChange("first-half")}
              className={`rounded-md px-2.5 py-1 font-medium transition ${
                viewMode === "first-half"
                  ? "bg-[#0E72BC] text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              1º Turno (1–19)
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("second-half")}
              className={`rounded-md px-2.5 py-1 font-medium transition ${
                viewMode === "second-half"
                  ? "bg-[#0E72BC] text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              2º Turno (20–38)
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("full")}
              className={`rounded-md px-2.5 py-1 font-medium transition ${
                viewMode === "full"
                  ? "bg-[#0E72BC] text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Completa (1–38)
            </button>
          </div>

          {viewMode !== "full" && (
            <label className="ml-1 inline-flex cursor-pointer items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200">
              <input
                type="checkbox"
                checked={zoomXAxis}
                onChange={(e) => onZoomXAxisChange(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-zinc-600 bg-zinc-900 accent-[#0E72BC]"
              />
              Zoom no eixo X
            </label>
          )}
        </div>

        {/* Presets rápidos */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Presets
          </span>
          {COMPARISON_PRESETS.map((preset) => {
            const active = isPresetActive(preset, hiddenYears);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset)}
                className={`rounded-md border px-2 py-1 text-xs font-medium transition ${
                  active
                    ? "border-[#0E72BC] bg-[#0E72BC]/20 text-[#7ec8f5]"
                    : "border-white/10 bg-zinc-900/70 text-zinc-400 hover:border-white/25 hover:text-white"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pílulas de temporadas (clique para ocultar/exibir, hover para destacar) */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/5 pt-3">
        <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Temporadas
        </span>
        {COMPARISON_YEARS.map((y) => {
          const off = hiddenYears.has(y);
          const focused = focusedYear === y;
          const isCurrent = y === CURRENT_SEASON_YEAR;
          return (
            <button
              key={y}
              type="button"
              onClick={() => onToggleYear(y)}
              onMouseEnter={() => onFocusYear(y)}
              onMouseLeave={() => onFocusYear(null)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                off
                  ? "border-zinc-800 text-zinc-600 line-through opacity-50"
                  : focused
                    ? "border-white bg-white/10 text-white"
                    : isCurrent
                      ? "border-[#0E72BC] bg-[#0E72BC]/15 text-[#7ec8f5]"
                      : "border-white/15 bg-zinc-900/60 text-zinc-200 hover:border-white/35"
              }`}
            >
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{
                  backgroundColor: off ? "#3f3f46" : YEAR_LINE_COLORS[y],
                }}
              />
              {y}
            </button>
          );
        })}
        <span className="ml-auto hidden text-[11px] text-zinc-500 md:inline">
          Passe o mouse para destacar · clique para ocultar
        </span>
      </div>
    </div>
  );
}
