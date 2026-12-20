import { HeaderHero } from "@/components/HeaderHero";
import { DashboardWorkspace } from "@/components/DashboardWorkspace";
import { loadSeasonsServer } from "@/lib/loadSeasons.server";
import { loadPostsServer } from "@/lib/loadPosts.server";

export default async function Home() {
  const seasons = loadSeasonsServer();
  const feed = await loadPostsServer();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <HeaderHero seasons={seasons} postCount={feed.posts.length} />
      <div className="mt-10 space-y-12">
        <DashboardWorkspace seasons={seasons} feed={feed} />
      </div>
    </div>
  );
}
