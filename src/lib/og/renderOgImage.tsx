import { readFileSync } from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { OgCardTemplate, type OgCardProps } from "./OgCardTemplate";

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png" as const;

const FONTS_DIR = path.join(process.cwd(), "src", "assets", "fonts");

type FontSpec = {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 700;
  style: "normal";
};

let cachedFonts: FontSpec[] | null = null;

function readFontBuffer(filename: string): ArrayBuffer {
  const buf = readFileSync(path.join(FONTS_DIR, filename));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

function loadOgFonts(): FontSpec[] {
  if (cachedFonts) return cachedFonts;
  cachedFonts = [
    {
      name: "Geist",
      data: readFontBuffer("Geist-Regular.woff"),
      weight: 400,
      style: "normal",
    },
    {
      name: "Geist",
      data: readFontBuffer("Geist-Bold.woff"),
      weight: 700,
      style: "normal",
    },
    {
      name: "Geist Mono",
      data: readFontBuffer("GeistMono-Bold.woff"),
      weight: 700,
      style: "normal",
    },
  ];
  return cachedFonts;
}

/**
 * Gera uma imagem Open Graph PNG 1200×630 usando `next/og` + fontes locais Geist.
 * Reutilizável por qualquer rota do App Router (`opengraph-image.tsx`).
 */
export function renderOgImage(props: OgCardProps): ImageResponse {
  return new ImageResponse(<OgCardTemplate {...props} />, {
    ...OG_SIZE,
    fonts: loadOgFonts(),
  });
}
