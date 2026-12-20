import path from "node:path";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import {
  parseSubstackFeed,
  SUBSTACK_FEED_URL,
  type SubstackFeed,
} from "../src/lib/posts";
import { hasFeedContentChanged, parseSubstackRss } from "./lib/substackRss";

const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "data", "posts.json");
const FETCH_TIMEOUT_MS = 8_000;

/**
 * `--build`: modo usado pelo `prebuild` (npm roda antes de `next build`).
 * Busca o feed uma única vez, antes do Next, e grava `data/posts.json`;
 * home e capas PNG leem esse mesmo arquivo, então todos os workers do build
 * enxergam a mesma lista de posts. Qualquer falha é logada e o build segue
 * com o snapshot commitado (exit 0). Sem `--build` (refresh manual), falha
 * com exit 1 como antes.
 */
const BUILD_MODE = process.argv.includes("--build");

function loadExisting(): SubstackFeed | null {
  if (!existsSync(OUT)) return null;
  try {
    const raw = JSON.parse(readFileSync(OUT, "utf8")) as unknown;
    return parseSubstackFeed(raw);
  } catch {
    return null;
  }
}

async function main() {
  const prev = loadExisting();

  if (process.env.SUBSTACK_FEED_FETCH?.trim().toLowerCase() === "off") {
    console.log(
      `[substack] SUBSTACK_FEED_FETCH=off — usando snapshot data/posts.json (${prev?.posts.length ?? 0} posts).`
    );
    return;
  }

  const fetchUrl = process.env.SUBSTACK_FEED_URL?.trim() || SUBSTACK_FEED_URL;
  const res = await fetch(fetchUrl, {
    headers: {
      accept: "application/rss+xml, application/xml, text/xml",
      "user-agent": "gremio-performance-rss-sync/1.0",
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${fetchUrl}: HTTP ${res.status}`);
  }
  const xml = await res.text();
  const next = parseSubstackRss(xml, {
    // Mantém a URL canônica no JSON mesmo buscando via override/proxy.
    feedUrl: SUBSTACK_FEED_URL,
    updatedAt: new Date().toISOString(),
  });

  if (next.posts.length === 0 && (prev?.posts.length ?? 0) > 0) {
    throw new Error("feed retornou 0 posts; mantendo o snapshot");
  }

  if (!hasFeedContentChanged(prev, next)) {
    console.log(
      `[substack] feed sem novidades (${next.posts.length} posts) — mantendo ${OUT}.`
    );
    return;
  }

  mkdirSync(path.dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(next, null, 2) + "\n", "utf8");
  console.log(
    `[substack] feed atualizado -> ${OUT} (${next.posts.length} posts, mais recente: "${next.posts[0]?.title ?? "—"}").`
  );
}

main().catch((e) => {
  if (BUILD_MODE) {
    console.error(
      `[substack] FALHA ao buscar o feed antes do build — usando snapshot data/posts.json. Erro: ${
        e instanceof Error ? e.message : String(e)
      }`
    );
    return;
  }
  console.error(e);
  process.exit(1);
});
