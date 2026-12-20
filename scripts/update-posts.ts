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

function loadExisting(): SubstackFeed | null {
  if (!existsSync(OUT)) return null;
  try {
    const raw = JSON.parse(readFileSync(OUT, "utf8")) as unknown;
    return parseSubstackFeed(raw);
  } catch {
    return null;
  }
}

/**
 * Refresh manual do snapshot `data/posts.json` (rodar localmente).
 * O site em produção busca o feed em build time na Netlify; este script
 * existe para atualizar o fallback commitado quando quiser.
 */
async function main() {
  const fetchUrl = process.env.SUBSTACK_FEED_URL?.trim() || SUBSTACK_FEED_URL;
  const res = await fetch(fetchUrl, {
    headers: {
      accept: "application/rss+xml, application/xml, text/xml",
      "user-agent": "gremio-performance-rss-sync/1.0",
    },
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

  const prev = loadExisting();
  if (!hasFeedContentChanged(prev, next)) {
    console.log(
      `Substack RSS sem novidades (${next.posts.length} posts) — mantendo ${OUT}.`
    );
    return;
  }

  mkdirSync(path.dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(next, null, 2) + "\n", "utf8");
  console.log(
    `Substack RSS atualizado -> ${OUT} (${next.posts.length} posts, mais recente: "${next.posts[0]?.title ?? "—"}").`
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
