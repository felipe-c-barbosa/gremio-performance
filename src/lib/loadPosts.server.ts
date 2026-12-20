import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  parseSubstackFeed,
  SUBSTACK_FEED_URL,
  SUBSTACK_PUBLICATION_URL,
  type SubstackFeed,
} from "./posts";

const POSTS_PATH = path.join(process.cwd(), "data", "posts.json");

export function createEmptySubstackFeed(): SubstackFeed {
  return {
    publicationTitle: "Gremismo",
    publicationDescription: "Grêmio sob o sol e à sombra",
    publicationUrl: SUBSTACK_PUBLICATION_URL,
    feedUrl: SUBSTACK_FEED_URL,
    posts: [],
  };
}

/**
 * Carrega `data/posts.json` em tempo de build (`output: "export"`).
 *
 * O feed do Substack é buscado uma única vez no `prebuild`
 * (`scripts/update-posts.ts --build`), que atualiza este arquivo antes do
 * `next build`. Assim home e capas PNG leem a mesma lista em todos os workers.
 */
export function loadPostsServer(): SubstackFeed {
  if (!existsSync(POSTS_PATH)) {
    return createEmptySubstackFeed();
  }
  const raw = JSON.parse(readFileSync(POSTS_PATH, "utf8")) as unknown;
  return parseSubstackFeed(raw);
}
