import Image from "next/image";
import { formatPostDatePt, type SubstackFeed } from "@/lib/posts";

type Props = {
  feed: SubstackFeed;
};

const MAX_DISPLAY_POSTS = 6;

export function SubstackPostsSection({ feed }: Props) {
  const posts = feed.posts.slice(0, MAX_DISPLAY_POSTS);
  if (posts.length === 0) return null;

  const isSingleFeatured = posts.length === 1;

  return (
    <section
      id="textos"
      className="scroll-mt-24 rounded-2xl border border-white/10 bg-zinc-900/40 p-4 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#7ec8f5]">
            Gremismo · Substack
          </p>
          <h2 className="mt-1 text-lg font-semibold text-white sm:text-xl">
            Textos & Análises
          </h2>
          <p className="mt-0.5 text-sm text-zinc-500">
            {feed.publicationDescription || "Grêmio sob o sol e à sombra"}
          </p>
        </div>

        <a
          href={feed.publicationUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-[#0E72BC]/60 bg-[#0E72BC]/15 px-3.5 py-2 text-xs font-semibold text-[#7ec8f5] transition hover:border-[#0E72BC] hover:bg-[#0E72BC] hover:text-white sm:self-auto"
        >
          <span>Assinar no Substack</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>

      {isSingleFeatured ? (
        (() => {
          const post = posts[0]!;
          return (
            <article className="mt-5 overflow-hidden rounded-xl border border-white/10 bg-zinc-950/75 transition hover:border-[#0E72BC]/60">
              <a
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group grid items-center md:grid-cols-12"
              >
                <div className="relative overflow-hidden border-b border-white/10 bg-[#09090b] md:col-span-7 md:border-r md:border-b-0">
                  <Image
                    src={`/posts/${post.slug}/card.png`}
                    alt={`Capa do texto: ${post.title}`}
                    width={1200}
                    height={630}
                    className="aspect-[1200/630] w-full object-contain transition duration-300 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="flex h-full flex-col justify-between gap-4 p-5 sm:p-6 md:col-span-5">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-zinc-400">
                      <span>{formatPostDatePt(post.publishedAt)}</span>
                      <span className="text-zinc-600">·</span>
                      <span>{post.readingTimeMinutes} min de leitura</span>
                    </div>
                    <h3 className="text-xl font-bold leading-snug text-white transition group-hover:text-[#7ec8f5]">
                      {post.title}
                    </h3>
                    {post.description && (
                      <p className="text-sm leading-relaxed text-zinc-400">
                        {post.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-white/5 pt-4 text-xs">
                    <span className="text-zinc-500">Por {post.author}</span>
                    <span className="font-semibold text-[#7ec8f5] transition group-hover:translate-x-0.5">
                      Ler no Substack ↗
                    </span>
                  </div>
                </div>
              </a>
            </article>
          );
        })()
      ) : (
        <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <article
              key={post.slug}
              className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-zinc-950/75 transition hover:border-[#0E72BC]/60"
            >
              <a
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-full flex-col"
              >
                <div className="overflow-hidden border-b border-white/10 bg-zinc-950">
                  <Image
                    src={`/posts/${post.slug}/card.png`}
                    alt={`Capa do texto: ${post.title}`}
                    width={1200}
                    height={630}
                    className="aspect-[1200/630] w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                  <div className="space-y-2">
                    <p className="font-mono text-[11px] text-zinc-400">
                      {formatPostDatePt(post.publishedAt)} ·{" "}
                      {post.readingTimeMinutes} min
                    </p>
                    <h3 className="text-base font-bold leading-snug text-white transition group-hover:text-[#7ec8f5]">
                      {post.title}
                    </h3>
                    {post.description && (
                      <p className="line-clamp-3 text-xs leading-relaxed text-zinc-400">
                        {post.description}
                      </p>
                    )}
                  </div>

                  <span className="text-xs font-semibold text-[#7ec8f5]">
                    Ler no Substack ↗
                  </span>
                </div>
              </a>
            </article>
          ))}
        </div>
      )}

      {feed.posts.length > MAX_DISPLAY_POSTS && (
        <div className="mt-5 flex justify-center">
          <a
            href={feed.publicationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-white/15 bg-zinc-950 px-4 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-[#0E72BC] hover:text-white"
          >
            Ver todos os {feed.posts.length} textos no Substack ↗
          </a>
        </div>
      )}
    </section>
  );
}
