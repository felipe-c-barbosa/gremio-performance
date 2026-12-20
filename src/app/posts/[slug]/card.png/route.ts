import { loadPostsServer } from "@/lib/loadPosts.server";
import { formatPostDatePt } from "@/lib/posts";
import { renderOgImage } from "@/lib/og/renderOgImage";

export const dynamic = "force-static";

export async function generateStaticParams() {
  const feed = await loadPostsServer();
  return feed.posts.map((post) => ({ slug: post.slug }));
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const feed = await loadPostsServer();
  const post = feed.posts.find((p) => p.slug === slug);

  if (!post) {
    return new Response("Not found", { status: 404 });
  }

  const dateLabel = formatPostDatePt(post.publishedAt);
  const badge = `${dateLabel} · ${post.readingTimeMinutes} min`;
  const host = (() => {
    try {
      return new URL(feed.publicationUrl).host;
    } catch {
      return "gremismo.substack.com";
    }
  })();

  return renderOgImage({
    eyebrow: "Gremismo · Substack",
    badge,
    title: post.title,
    subtitle: post.description || feed.publicationDescription,
    footerLeft: host,
    footerRight: feed.publicationDescription || "Grêmio sob o sol e à sombra",
  });
}
