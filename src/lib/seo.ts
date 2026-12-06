import type { Metadata } from "next";
import {
  CURRENT_SEASON_YEAR,
  FIRST_COMPARISON_YEAR,
  LAST_COMPARISON_YEAR,
  formatHistoricalYearsList,
} from "./seasons.config";

export const SITE_NAME = "Grêmio no Brasileirão";

export const DEFAULT_TITLE = `${SITE_NAME} | Comparativo ${FIRST_COMPARISON_YEAR}–${LAST_COMPARISON_YEAR}`;

export const DEFAULT_DESCRIPTION = `Dashboard comparando a campanha do Grêmio no Brasileirão ${CURRENT_SEASON_YEAR} com ${formatHistoricalYearsList()}.`;

export type PageMetadataInput = {
  /** Título específico da rota (composto com "%s | Grêmio no Brasileirão"). */
  title?: string;
  description?: string;
  /** Caminho relativo da página (ex.: "/", "/sobre", "/temporada/2026"). */
  path?: string;
  /** Tipo Open Graph (padrão: "website"). */
  ogType?: "website" | "article";
  /** URL relativa ou absoluta para sobrescrever a imagem OG herdada da rota. */
  ogImage?: string;
  /** Alt text opcional para a imagem OG customizada. */
  ogImageAlt?: string;
};

/**
 * Gera metadados completos (title, description, canonical, Open Graph e Twitter Card)
 * para a home e qualquer nova página do site.
 *
 * Rotas sem `ogImage` herdam automaticamente `src/app/opengraph-image.tsx` (ou um
 * `opengraph-image.tsx` específico na pasta da própria rota).
 */
export function createPageMetadata(input: PageMetadataInput = {}): Metadata {
  const title = input.title;
  const fullTitle = title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE;
  const description = input.description ?? DEFAULT_DESCRIPTION;
  const path = input.path ?? "/";
  const imageAlt = input.ogImageAlt ?? fullTitle;

  return {
    ...(title ? { title } : {}),
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      type: input.ogType ?? "website",
      locale: "pt_BR",
      siteName: SITE_NAME,
      url: path,
      title: fullTitle,
      description,
      ...(input.ogImage
        ? {
            images: [
              {
                url: input.ogImage,
                width: 1200,
                height: 630,
                alt: imageAlt,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      ...(input.ogImage ? { images: [input.ogImage] } : {}),
    },
  };
}
