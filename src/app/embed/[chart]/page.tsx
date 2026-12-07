import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { loadSeasonsServer } from "@/lib/loadSeasons.server";
import {
  CHART_SLUGS,
  getChartDefinition,
} from "@/lib/charts.config";
import { createPageMetadata } from "@/lib/seo";
import { EmbedChartView } from "@/components/embed/EmbedChartView";

export const dynamic = "force-static";

export function generateStaticParams() {
  return CHART_SLUGS.map((chart) => ({ chart }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ chart: string }>;
}): Promise<Metadata> {
  const { chart } = await params;
  const def = getChartDefinition(chart);
  if (!def) {
    return createPageMetadata();
  }
  return createPageMetadata({
    title: def.title,
    description: def.description,
    path: `/embed/${def.slug}`,
  });
}

export default async function EmbedChartPage({
  params,
}: {
  params: Promise<{ chart: string }>;
}) {
  const { chart } = await params;
  const def = getChartDefinition(chart);
  if (!def) {
    notFound();
  }

  const seasons = loadSeasonsServer();

  return (
    <Suspense
      fallback={
        <div className="flex min-h-[380px] items-center justify-center bg-[#09090b] text-xs text-zinc-500">
          Carregando gráfico...
        </div>
      }
    >
      <EmbedChartView chart={def} seasons={seasons} />
    </Suspense>
  );
}
