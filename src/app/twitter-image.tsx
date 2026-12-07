import Image from "./opengraph-image";
import { OG_CONTENT_TYPE, OG_SIZE } from "@/lib/og/renderOgImage";
import {
  FIRST_COMPARISON_YEAR,
  LAST_COMPARISON_YEAR,
} from "@/lib/data";

export const dynamic = "force-static";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = `Grêmio no Brasileirão — Comparativo ${FIRST_COMPARISON_YEAR}–${LAST_COMPARISON_YEAR}`;

export default Image;
