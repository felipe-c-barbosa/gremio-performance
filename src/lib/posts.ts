import { z } from "zod";

export const SUBSTACK_FEED_URL = "https://gremismo.substack.com/feed.xml";
export const SUBSTACK_PUBLICATION_URL = "https://gremismo.substack.com";

export const substackPostSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  url: z.string().url(),
  publishedAt: z.string(),
  author: z.string(),
  readingTimeMinutes: z.number().int().positive(),
});

export type SubstackPost = z.infer<typeof substackPostSchema>;

export const substackFeedSchema = z.object({
  publicationTitle: z.string(),
  publicationDescription: z.string(),
  publicationUrl: z.string().url(),
  feedUrl: z.string().url(),
  updatedAt: z.string().optional(),
  posts: z.array(substackPostSchema),
});

export type SubstackFeed = z.infer<typeof substackFeedSchema>;

export function parseSubstackFeed(raw: unknown): SubstackFeed {
  return substackFeedSchema.parse(raw);
}

export function formatPostDatePt(iso: string): string {
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "America/Sao_Paulo",
    })
      .format(new Date(iso))
      .replace(/ de /g, " ")
      .replace(/\.$/, "");
  } catch {
    return iso.slice(0, 10);
  }
}
