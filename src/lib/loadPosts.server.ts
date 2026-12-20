import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  parseSubstackFeed,
  SUBSTACK_FEED_URL,
  SUBSTACK_PUBLICATION_URL,
  type SubstackFeed,
} from "./posts";
import { parseSubstackRss } from "./substackRss";

const POSTS_PATH = path.join(process.cwd(), "data", "posts.json");
const FETCH_TIMEOUT_MS = 8_000;

export function createEmptySubstackFeed(): SubstackFeed {
  return {
    publicationTitle: "Gremismo",
    publicationDescription: "Grêmio sob o sol e à sombra",
    publicationUrl: SUBSTACK_PUBLICATION_URL,
    feedUrl: SUBSTACK_FEED_URL,
    posts: [],
  };
}

function loadPostsSnapshot(): SubstackFeed {
  if (!existsSync(POSTS_PATH)) {
    return createEmptySubstackFeed();
  }
  const raw = JSON.parse(readFileSync(POSTS_PATH, "utf8")) as unknown;
  return parseSubstackFeed(raw);
}

/**
 * Busca o feed do Gremismo em tempo de build.
 *
 * O fetch roda no build da Netlify (não no GitHub Actions, cujos IPs o
 * Substack/Cloudflare bloqueia com HTTP 403). Qualquer erro de rede, HTTP ou
 * parse é logado no output do build e cai para o snapshot commitado em
 * `data/posts.json`, para o site nunca quebrar por causa do feed.
 *
 * - `SUBSTACK_FEED_URL`: sobrescreve a URL buscada (ex.: proxy); o `feedUrl`
 *   gravado nos dados continua sendo a URL canônica.
 * - `SUBSTACK_FEED_FETCH=off`: pula o fetch (dev offline) e usa o snapshot.
 */
async function fetchPostsFeed(): Promise<SubstackFeed> {
  const snapshot = loadPostsSnapshot();

  if (process.env.SUBSTACK_FEED_FETCH?.trim().toLowerCase() === "off") {
    console.log(
      `[substack] SUBSTACK_FEED_FETCH=off — usando snapshot data/posts.json (${snapshot.posts.length} posts).`
    );
    return snapshot;
  }

  const fetchUrl = process.env.SUBSTACK_FEED_URL?.trim() || SUBSTACK_FEED_URL;
  try {
    const res = await fetch(fetchUrl, {
      headers: {
        accept: "application/rss+xml, application/xml, text/xml",
        "user-agent": "gremio-performance-rss-sync/1.0",
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const xml = await res.text();
    const feed = parseSubstackRss(xml, {
      feedUrl: SUBSTACK_FEED_URL,
      updatedAt: new Date().toISOString(),
    });
    if (feed.posts.length === 0 && snapshot.posts.length > 0) {
      throw new Error("feed retornou 0 posts");
    }
    console.log(
      `[substack] feed atualizado em build time: ${feed.posts.length} posts (mais recente: "${feed.posts[0]?.title ?? "—"}").`
    );
    return feed;
  } catch (error) {
    console.error(
      `[substack] FALHA ao buscar ${fetchUrl} em build time — usando snapshot data/posts.json (${snapshot.posts.length} posts). Erro: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
    return snapshot;
  }
}

let feedPromise: Promise<SubstackFeed> | null = null;

/**
 * Carrega os textos do Gremismo em tempo de build (`output: "export"`):
 * fetch do feed com fallback para `data/posts.json`. O resultado é
 * memoizado por processo para home e capas PNG compartilharem um fetch.
 */
export function loadPostsServer(): Promise<SubstackFeed> {
  feedPromise ??= fetchPostsFeed();
  return feedPromise;
}
