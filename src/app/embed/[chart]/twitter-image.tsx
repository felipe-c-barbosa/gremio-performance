import Image from "./opengraph-image";
import { CHART_SLUGS } from "@/lib/charts.config";
import { OG_CONTENT_TYPE, OG_SIZE } from "@/lib/og/renderOgImage";

export const dynamic = "force-static";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return CHART_SLUGS.map((chart) => ({ chart }));
}

export default Image;
