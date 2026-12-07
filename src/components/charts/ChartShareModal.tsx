"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { SeasonData } from "@/lib/types";
import {
  formatRoundRangeLabel,
  type RoundRange,
} from "@/lib/data";
import {
  buildEmbedPath,
  buildIframeSnippet,
  getChartDefinition,
  visibleYearsList,
  type ChartSlug,
  type ViewMode,
} from "@/lib/charts.config";
import {
  exportRechartsContainerToPng,
  exportRoundResultsToPng,
  legendForYears,
  type PngLegendItem,
} from "@/lib/exportChartPng";

type Props = {
  slug: ChartSlug;
  headingTitle: string;
  viewMode: ViewMode;
  zoomXAxis: boolean;
  compareRange: RoundRange | null;
  chartRange: RoundRange;
  hiddenYears: Set<number>;
  byYear: Map<number, SeasonData>;
  getChartContainer: () => HTMLElement | null;
};

const HEIGHT_PRESETS = [
  { label: "Compacto (420px)", value: 420 },
  { label: "Padrão (500px)", value: 500 },
  { label: "Alto (580px)", value: 580 },
] as const;

export function ChartShareButton({
  slug,
  headingTitle,
  viewMode,
  zoomXAxis,
  compareRange,
  chartRange,
  hiddenYears,
  byYear,
  getChartContainer,
}: Props) {
  const def = getChartDefinition(slug)!;
  const [open, setOpen] = useState(false);
  const [iframeHeight, setIframeHeight] = useState<number>(
    def.defaultIframeHeight
  );
  const [copiedKey, setCopiedKey] = useState<"link" | "iframe" | null>(null);
  const [exportStatus, setExportStatus] = useState<
    "idle" | "exporting" | "done" | "error"
  >("idle");
  const [origin, setOrigin] = useState<string>("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const embedPath = useMemo(
    () =>
      buildEmbedPath(slug, {
        viewMode,
        zoomXAxis,
        hiddenYears,
      }),
    [slug, viewMode, zoomXAxis, hiddenYears]
  );

  const absoluteUrl = useMemo(
    () => (origin ? `${origin}${embedPath}` : embedPath),
    [origin, embedPath]
  );

  const iframeSnippet = useMemo(
    () => buildIframeSnippet(absoluteUrl, def, iframeHeight),
    [absoluteUrl, def, iframeHeight]
  );

  const copyText = useCallback(async (text: string, key: "link" | "iframe") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Fallback silencioso caso o navegador bloqueie clipboard em contexto não seguro
    }
  }, []);

  const handleDownloadPng = useCallback(async () => {
    setExportStatus("exporting");
    try {
      const rangeLabel = formatRoundRangeLabel(compareRange);
      const visible = visibleYearsList(hiddenYears);
      const subtitle = `${rangeLabel} · Temporadas: ${visible.join(", ")}`;
      const footerDomain = origin
        ? origin.replace(/^https?:\/\//, "")
        : "Grêmio no Brasileirão";
      const filename = `gremio-${slug}-${viewMode}.png`;

      const legend: PngLegendItem[] =
        slug === "casa-fora"
          ? [
              { label: "Mandante (Casa)", color: "#0E72BC" },
              { label: "Visitante (Fora)", color: "#e4e4e7" },
            ]
          : slug === "resultados"
            ? [
                { label: "Vitória", color: "#22c55e" },
                { label: "Empate", color: "#eab308" },
                { label: "Derrota", color: "#ef4444" },
                { label: "Ponto na base = Casa", color: "#a1a1aa" },
              ]
            : legendForYears(hiddenYears);

      if (slug === "resultados") {
        await exportRoundResultsToPng(byYear, chartRange, hiddenYears, {
          filename,
          title: headingTitle,
          subtitle,
          legend,
          footerDomain,
        });
      } else {
        const container = getChartContainer();
        if (!container) throw new Error("Container do gráfico indisponível.");
        await exportRechartsContainerToPng(container, {
          filename,
          title: headingTitle,
          subtitle,
          legend,
          footerDomain,
        });
      }
      setExportStatus("done");
      setTimeout(() => setExportStatus("idle"), 2500);
    } catch {
      setExportStatus("error");
      setTimeout(() => setExportStatus("idle"), 3000);
    }
  }, [
    byYear,
    chartRange,
    compareRange,
    getChartContainer,
    headingTitle,
    hiddenYears,
    origin,
    slug,
    viewMode,
  ]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Compartilhar ou incorporar gráfico: ${headingTitle}`}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-950/70 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-[#0E72BC] hover:text-[#7ec8f5]"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
        <span>Compartilhar</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`share-title-${slug}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/15 bg-zinc-950 shadow-2xl">
            {/* Faixa tricolor superior */}
            <div className="flex h-1 w-full">
              <span className="flex-1 bg-[#1ca9e6]" />
              <span className="w-12 bg-zinc-950" />
              <span className="flex-1 bg-white" />
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              {/* Cabeçalho */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7ec8f5]">
                    Compartilhar / Incorporar
                  </p>
                  <h3
                    id={`share-title-${slug}`}
                    className="mt-0.5 text-lg font-semibold text-white"
                  >
                    {headingTitle}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-400">
                    {formatRoundRangeLabel(compareRange)} ·{" "}
                    {visibleYearsList(hiddenYears).join(", ")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Fechar janela"
                  className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-zinc-400 transition hover:border-white/25 hover:text-white"
                >
                  ✕
                </button>
              </div>

              {/* 1. Exportar PNG (Substack / X / WhatsApp) */}
              <div className="rounded-xl border border-[#0E72BC]/40 bg-[#0E72BC]/10 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      1. Baixar imagem PNG (2× Retina)
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-300">
                      Ideal para colar direto no <strong>Substack</strong>, X ou
                      WhatsApp — já inclui título, legenda e crédito.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    disabled={exportStatus === "exporting"}
                    className="shrink-0 rounded-lg bg-[#0E72BC] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1484d6] disabled:opacity-60"
                  >
                    {exportStatus === "exporting"
                      ? "Gerando PNG..."
                      : exportStatus === "done"
                        ? "PNG baixado ✓"
                        : exportStatus === "error"
                          ? "Tentar novamente"
                          : "Baixar PNG"}
                  </button>
                </div>
              </div>

              {/* 2. Link direto do gráfico (card OG no Substack) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-white">
                    2. Link direto do gráfico
                  </p>
                  <a
                    href={embedPath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-[#7ec8f5] underline-offset-2 hover:underline"
                  >
                    Abrir prévia ↗
                  </a>
                </div>
                <p className="text-xs text-zinc-400">
                  Cole no Substack para gerar um card clicável com imagem Open
                  Graph exclusiva deste gráfico.
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={absoluteUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full min-w-0 rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 font-mono text-xs text-zinc-200 focus:border-[#0E72BC] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => copyText(absoluteUrl, "link")}
                    className="shrink-0 rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-200 transition hover:border-white/35 hover:text-white"
                  >
                    {copiedKey === "link" ? "Copiado ✓" : "Copiar"}
                  </button>
                </div>
              </div>

              {/* 3. Código iframe (outros sites / blogs / Notion) */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-white">
                    3. Incorporar via <code className="font-mono text-[#7ec8f5]">&lt;iframe&gt;</code>
                  </p>
                  <div className="flex gap-1">
                    {HEIGHT_PRESETS.map((p) => (
                      <button
                        key={p.value}
                        type="button"
                        onClick={() => setIframeHeight(p.value)}
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition ${
                          iframeHeight === p.value
                            ? "border-[#0E72BC] bg-[#0E72BC]/20 text-[#7ec8f5]"
                            : "border-white/10 text-zinc-400 hover:text-white"
                        }`}
                      >
                        {p.value}px
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-zinc-400">
                  Para blogs (WordPress, Ghost), Notion ou sites HTML — atualiza
                  automaticamente a cada rodada.
                </p>
                <textarea
                  readOnly
                  rows={3}
                  value={iframeSnippet}
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full resize-none rounded-lg border border-white/10 bg-zinc-900 p-3 font-mono text-[11px] text-zinc-200 focus:border-[#0E72BC] focus:outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => copyText(iframeSnippet, "iframe")}
                    className="rounded-lg border border-white/15 bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-white/35 hover:text-white"
                  >
                    {copiedKey === "iframe" ? "Código copiado ✓" : "Copiar código"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
