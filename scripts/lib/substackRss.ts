import * as cheerio from "cheerio";
import {
  SUBSTACK_FEED_URL,
  SUBSTACK_PUBLICATION_URL,
  substackFeedSchema,
  type SubstackFeed,
  type SubstackPost,
} from "../../src/lib/posts";

function decodeHtmlText(raw: string): string {
  if (!raw) return "";
  const $ = cheerio.load(`<div>${raw}</div>`);
  return $("div").text().replace(/\s+/g, " ").trim();
}

export function slugFromSubstackUrl(url: string, fallbackTitle: string): string {
  try {
    const pathname = new URL(url).pathname;
    const match = pathname.match(/\/p\/([^/?#]+)/i);
    if (match?.[1]) {
      return match[1].toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
    }
  } catch {
    // fallback below
  }
  const slug = fallbackTitle
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "post";
}

export function estimateReadingTimeMinutes(htmlOrText: string): number {
  const plain = decodeHtmlText(htmlOrText);
  if (!plain) return 1;
  const words = plain.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

function toIsoDate(rawDate: string): string {
  const dt = new Date(rawDate);
  if (Number.isNaN(dt.getTime())) {
    return new Date().toISOString();
  }
  return dt.toISOString();
}

/**
 * Faz o parse do XML RSS 2.0 do Substack e retorna o objeto validado pelo schema Zod.
 */
export function parseSubstackRss(
  xml: string,
  options?: { feedUrl?: string; updatedAt?: string }
): SubstackFeed {
  const $ = cheerio.load(xml, { xmlMode: true });
  const channel = $("rss > channel").first();
  if (channel.length === 0) {
    throw new Error("XML RSS inválido: elemento <rss><channel> não encontrado.");
  }

  const publicationTitle =
    decodeHtmlText(channel.children("title").first().text()) || "Gremismo";
  const publicationDescription =
    decodeHtmlText(channel.children("description").first().text()) ||
    "Grêmio sob o sol e à sombra";
  const publicationUrl =
    channel.children("link").first().text().trim() || SUBSTACK_PUBLICATION_URL;

  const seenSlugs = new Set<string>();
  const posts: SubstackPost[] = [];

  channel.children("item").each((_idx, el) => {
    const item = $(el);
    const title = decodeHtmlText(item.children("title").first().text());
    const link = item.children("link").first().text().trim();
    if (!title || !link) return;

    const description = decodeHtmlText(
      item.children("description").first().text()
    );
    const pubDateRaw = item.children("pubDate").first().text().trim();
    const author =
      decodeHtmlText(item.find("dc\\:creator").first().text()) ||
      publicationTitle;
    const contentEncoded = item.find("content\\:encoded").first().text();
    const readingTimeMinutes = estimateReadingTimeMinutes(
      contentEncoded || description
    );

    const baseSlug = slugFromSubstackUrl(link, title);
    let slug = baseSlug;
    let suffix = 2;
    while (seenSlugs.has(slug)) {
      slug = `${baseSlug}-${suffix++}`;
    }
    seenSlugs.add(slug);

    posts.push({
      slug,
      title,
      description,
      url: link,
      publishedAt: toIsoDate(pubDateRaw),
      author,
      readingTimeMinutes,
    });
  });

  posts.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  return substackFeedSchema.parse({
    publicationTitle,
    publicationDescription,
    publicationUrl,
    feedUrl: options?.feedUrl ?? SUBSTACK_FEED_URL,
    ...(options?.updatedAt ? { updatedAt: options.updatedAt } : {}),
    posts,
  });
}

/**
 * Compara dois feeds ignorando `updatedAt` para evitar commits vazios no CI
 * quando nenhum post novo ou editado entrou no RSS.
 */
export function hasFeedContentChanged(
  prev: SubstackFeed | null,
  next: SubstackFeed
): boolean {
  if (!prev) return true;
  const strip = (f: SubstackFeed) => ({
    publicationTitle: f.publicationTitle,
    publicationDescription: f.publicationDescription,
    publicationUrl: f.publicationUrl,
    feedUrl: f.feedUrl,
    posts: f.posts,
  });
  return JSON.stringify(strip(prev)) !== JSON.stringify(strip(next));
}

/**
 * Decide se o `prebuild` (`scripts/update-posts.ts --build`) deve buscar o RSS
 * na rede ou reutilizar o snapshot `data/posts.json`.
 *
 * - `SUBSTACK_FEED_FETCH=off|false|0`: sempre pula (kill switch inclusive na Netlify)
 * - `SUBSTACK_FEED_FETCH=on|true|1`: sempre busca (inclusive em build local)
 * - Padrão sem variável: busca em CI/Netlify e usa snapshot em builds locais
 *   para não sujar `data/posts.json` no working tree nem travar offline.
 */
export function shouldFetchFeedInBuild(
  env: Record<string, string | undefined>
): { shouldFetch: boolean; reason: string } {
  const mode = env.SUBSTACK_FEED_FETCH?.trim().toLowerCase();
  if (mode === "off" || mode === "false" || mode === "0") {
    return { shouldFetch: false, reason: `SUBSTACK_FEED_FETCH=${mode}` };
  }
  if (mode === "on" || mode === "true" || mode === "1") {
    return { shouldFetch: true, reason: `SUBSTACK_FEED_FETCH=${mode}` };
  }
  if (env.NETLIFY === "true" || env.CI === "true") {
    return {
      shouldFetch: true,
      reason: env.NETLIFY === "true" ? "NETLIFY" : "CI",
    };
  }
  return { shouldFetch: false, reason: "build local" };
}
